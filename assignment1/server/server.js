
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

async function getQuranAccessToken() {
  const clientId = process.env.QURAN_CLIENT_ID;
  const clientSecret = process.env.QURAN_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Quran Foundation credentials are missing");
  }

  const credentials = Buffer
    .from(`${clientId}:${clientSecret}`)
    .toString("base64");

  const response = await fetch(
    "https://prelive-oauth2.quran.foundation/oauth2/token",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        scope: "post.read"
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error_description || data.message || "Token request failed"
    );
  }

  return data.access_token;
}

async function fetchReflections(params) {
  const token = await getQuranAccessToken();

  const response = await fetch(
    `https://apis-prelive.quran.foundation/quran-reflect/v1/posts/feed?${params}`,
    {
      headers: {
        "x-auth-token": token,
        "x-client-id": process.env.QURAN_CLIENT_ID,
        Accept: "application/json"
      }
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || data.error || "Failed to fetch reflections"
    );
  }

  return data;
}

function createFeedParams() {
  return new URLSearchParams({
    tab: "public",
    languages: "1",
    limit: "100",
    "filter[postTypeIds]": "1"
  });
}

app.get("/", (req, res) => {
  res.json({
    message: "Quran Encyclopedia Backend is running"
  });
});

app.get("/api/quran-reflect/test", async (req, res) => {
  try {
    const token = await getQuranAccessToken();

    res.json({
      success: true,
      message: "Quran Reflect authentication successful",
      tokenReceived: Boolean(token)
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.get("/api/quran-reflect/posts", async (req, res) => {
  try {
    const data = await fetchReflections(createFeedParams());

    res.json(data);
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.get("/api/quran-reflect/random", async (req, res) => {
  try {
    const result = await fetchReflections(createFeedParams());

    const candidates = [];

    for (const post of result.data || []) {
      if (
        post.languageId !== 1 ||
        typeof post.body !== "string" ||
        !post.body.trim()
      ) {
        continue;
      }

      for (const reference of post.references || []) {
        const chapter = Number(reference.chapterId);
        const from = Number(reference.from);
        const to = Number(reference.to);

        if (
          Number.isInteger(chapter) &&
          chapter >= 1 &&
          chapter <= 114 &&
          Number.isInteger(from) &&
          Number.isInteger(to) &&
          from >= 1 &&
          to >= from
        ) {
          candidates.push({
            chapter,
            ayah: Math.floor(
              Math.random() * (to - from + 1)
            ) + from
          });
        }
      }
    }

    if (candidates.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No reflections with valid Quran references were found"
      });
    }

    const selected = candidates[
      Math.floor(Math.random() * candidates.length)
    ];

    const params = new URLSearchParams({
      tab: "public",
      languages: "1",
      limit: "20",
      "filter[postTypeIds]": "1",
      "filter[references][0][chapterId]": String(selected.chapter),
      "filter[references][0][from]": String(selected.ayah),
      "filter[references][0][to]": String(selected.ayah)
    });

    const verseResult = await fetchReflections(params);

    const reflections = (verseResult.data || []).filter(
      post =>
        post.languageId === 1 &&
        (post.references || []).some(reference =>
          Number(reference.chapterId) === selected.chapter &&
          Number(reference.from) <= selected.ayah &&
          Number(reference.to) >= selected.ayah
        )
    );

    res.json({
      chapter: selected.chapter,
      ayah: selected.ayah,
      data: reflections
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.get("/api/quran-reflect/verse", async (req, res) => {
  try {
    const chapter = Number(req.query.chapter);
    const ayah = Number(req.query.ayah);

    if (
      !Number.isInteger(chapter) ||
      chapter < 1 ||
      chapter > 114 ||
      !Number.isInteger(ayah) ||
      ayah < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid chapter and ayah number"
      });
    }

    const params = new URLSearchParams({
      tab: "public",
      languages: "1",
      limit: "20",
      "filter[postTypeIds]": "1",
      "filter[references][0][chapterId]": String(chapter),
      "filter[references][0][from]": String(ayah),
      "filter[references][0][to]": String(ayah)
    });

    const data = await fetchReflections(params);

    const arabicPosts = (data.data || []).filter(
      post =>
        post.languageId === 1 &&
        (post.references || []).some(reference =>
          Number(reference.chapterId) === chapter &&
          Number(reference.from) <= ayah &&
          Number(reference.to) >= ayah
        )
    );

    res.json({
      chapter,
      ayah,
      total: arabicPosts.length,
      data: arabicPosts
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
