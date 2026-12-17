const STATIC_EXT_RE = /\.(css|js|mjs|json|png|jpg|jpeg|webp|gif|svg|ico|mp3|m4a|wav|ogg|woff2?|ttf|map|txt|xml)$/i;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function upsertMetaProperty(html, prop, content) {
  const safeContent = escapeAttr(content);
  const tagRe = new RegExp(`<meta\\s+[^>]*property=["']${prop}["'][^>]*\\/?>`, "i");
  const newTag = `<meta property="${prop}" content="${safeContent}">`;
  if (tagRe.test(html)) {
    return html.replace(tagRe, newTag);
  }
  return html.replace(/<\/head>/i, `  ${newTag}\n</head>`);
}

function upsertMetaName(html, name, content) {
  const safeContent = escapeAttr(content);
  const tagRe = new RegExp(`<meta\\s+[^>]*name=["']${name}["'][^>]*\\/?>`, "i");
  const newTag = `<meta name="${name}" content="${safeContent}">`;
  if (tagRe.test(html)) {
    return html.replace(tagRe, newTag);
  }
  return html.replace(/<\/head>/i, `  ${newTag}\n</head>`);
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  if (STATIC_EXT_RE.test(url.pathname)) {
    return next();
  }

  const response = await next();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const rawGuest = (url.searchParams.get("name") || url.searchParams.get("Ten") || "").trim();
  const coupleLabel = "Văn Dưỡng & Thu Thuỷ";
  const dateLabel = "16–17.01.2027";

  const titleText = rawGuest
    ? `Thiệp Mời ${rawGuest} • ${coupleLabel}`
    : `Save The Date • ${coupleLabel} (${dateLabel})`;

  const descText = rawGuest
    ? `Trân trọng kính mời ${rawGuest} tới dự lễ cưới ${coupleLabel} • ${dateLabel}`
    : `Trân trọng kính mời bạn tới dự lễ cưới ${coupleLabel} • ${dateLabel}`;

  const previewImgUrl = `${url.origin}/anh-bia.JPG`;

  let html = await response.text();
  const safeTitleHtml = escapeHtml(titleText);

  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitleHtml}</title>`);
  } else {
    html = html.replace(/<\/head>/i, `  <title>${safeTitleHtml}</title>\n</head>`);
  }

  html = upsertMetaProperty(html, "og:type", "website");
  html = upsertMetaProperty(html, "og:url", url.toString());
  html = upsertMetaProperty(html, "og:title", titleText);
  html = upsertMetaProperty(html, "og:description", descText);
  html = upsertMetaProperty(html, "og:image", previewImgUrl);
  html = upsertMetaName(html, "twitter:card", "summary_large_image");
  html = upsertMetaName(html, "twitter:title", titleText);
  html = upsertMetaName(html, "twitter:description", descText);
  html = upsertMetaName(html, "twitter:image", previewImgUrl);

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("cache-control", "no-store, no-cache, must-revalidate");

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
