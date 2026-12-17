function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setOrCreateMeta(element, content) {
  element.setAttribute("content", content);
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  // Cho qua các file ảnh và tài nguyên tĩnh để trả đúng file gốc (như /anh-bia.jpg)
  if (/\.(jpg|jpeg|png|webp|gif|svg|ico|css|js|json|woff2?|mp4|mp3)$/i.test(url.pathname)) {
    return next();
  }

  // Lấy response gốc từ assets (thường là index.html)
  const response = await next();
  const contentType = response.headers.get("content-type") || "";

  // Chỉ xử lý nếu là trang HTML
  if (!contentType.includes("text/html")) {
    return response;
  }

  // Hỗ trợ cả ?name= và ?Ten=
  const rawName = (url.searchParams.get("name") || url.searchParams.get("Ten") || "").trim();
  const guestLabel = rawName ? ` ${rawName}` : "";

  const titleText = rawName
    ? `Thiệp Mời${guestLabel} • Nguyễn Dưỡng & Thu Thủy (16–17.01.2027)`
    : `Save The Date • Nguyễn Dưỡng & Thu Thủy (16–17.01.2027)`;

  const descriptionText = rawName
    ? `Trân trọng kính mời${guestLabel} tới dự lễ cưới Nguyễn Dưỡng & Thu Thủy • 16–17.01.2027`
    : `Trân trọng kính mời tới dự lễ cưới Nguyễn Dưỡng & Thu Thủy • 16–17.01.2027`;

  // Khớp đúng tên file ảnh trên repo: anh-bia.jpg
  const previewImgUrl = `${url.origin}/anh-bia.jpg`;
  const canonicalUrl = url.toString();

  const safeTitle = escapeHtml(titleText);
  const safeDesc = escapeHtml(descriptionText);
  const safeImg = escapeHtml(previewImgUrl);
  const safeUrl = escapeHtml(canonicalUrl);

  let hasTitle = false;
  let hasOgTitle = false;
  let hasOgDesc = false;
  let hasOgImage = false;
  let hasOgUrl = false;
  let hasTwTitle = false;
  let hasTwDesc = false;
  let hasTwImage = false;

  const rewriter = new HTMLRewriter()
    .on("title", {
      element(el) {
        hasTitle = true;
        el.setInnerContent(titleText);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        hasOgTitle = true;
        setOrCreateMeta(el, titleText);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        hasOgDesc = true;
        setOrCreateMeta(el, descriptionText);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        hasOgImage = true;
        setOrCreateMeta(el, previewImgUrl);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        hasOgUrl = true;
        setOrCreateMeta(el, canonicalUrl);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        hasTwTitle = true;
        setOrCreateMeta(el, titleText);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        hasTwDesc = true;
        setOrCreateMeta(el, descriptionText);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        hasTwImage = true;
        setOrCreateMeta(el, previewImgUrl);
      },
    })
    .on("head", {
      element(el) {
        const extraTags = [];
        if (!hasTitle) extraTags.push(`<title>${safeTitle}</title>`);
        if (!hasOgUrl) extraTags.push(`<meta property="og:url" content="${safeUrl}">`);
        if (!hasOgTitle) extraTags.push(`<meta property="og:title" content="${safeTitle}">`);
        if (!hasOgDesc) extraTags.push(`<meta property="og:description" content="${safeDesc}">`);
        if (!hasOgImage) extraTags.push(`<meta property="og:image" content="${safeImg}">`);
        if (!hasTwTitle) extraTags.push(`<meta name="twitter:title" content="${safeTitle}">`);
        if (!hasTwDesc) extraTags.push(`<meta name="twitter:description" content="${safeDesc}">`);
        if (!hasTwImage) extraTags.push(`<meta name="twitter:image" content="${safeImg}">`);

        if (extraTags.length > 0) {
          el.append(`\n${extraTags.join("\n")}\n`, { html: true });
        }
      },
    });

  return rewriter.transform(response);
}
