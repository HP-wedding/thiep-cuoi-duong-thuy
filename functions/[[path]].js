function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

class HeadMetaUpdater {
  constructor(ogData) {
    this.ogData = ogData;
    this.seenProperties = new Set();
  }

  element(element) {
    const prop = element.getAttribute("property");
    const nameAttr = element.getAttribute("name");
    const key = prop ? `prop:${prop}` : (nameAttr ? `name:${nameAttr}` : "");

    if (key && this.ogData.map.has(key)) {
      element.setAttribute("content", this.ogData.map.get(key));
      this.seenProperties.add(key);
    }
  }
}

class HeadMetaAppender {
  constructor(ogData) {
    this.ogData = ogData;
  }

  element(element) {
    const { title, description, imageUrl, pageUrl, siteName } = this.ogData;
    const missingTags = [];

    const requiredProps = [
      ["og:type", "website"],
      ["og:locale", "vi_VN"],
      ["og:site_name", siteName],
      ["og:url", pageUrl],
      ["og:title", title],
      ["og:description", description],
      ["og:image", imageUrl],
      ["og:image:secure_url", imageUrl],
      ["og:image:type", "image/jpeg"],
      ["og:image:width", "1200"],
      ["og:image:height", "630"]
    ];

    for (const [propName, val] of requiredProps) {
      if (!this.ogData.seen.has(`prop:${propName}`)) {
        missingTags.push(`<meta property="${propName}" content="${escapeHtml(val)}">`);
      }
    }

    const requiredNames = [
      ["twitter:card", "summary_large_image"],
      ["twitter:title", title],
      ["twitter:description", description],
      ["twitter:image", imageUrl]
    ];

    for (const [metaName, val] of requiredNames) {
      if (!this.ogData.seen.has(`name:${metaName}`)) {
        missingTags.push(`<meta name="${metaName}" content="${escapeHtml(val)}">`);
      }
    }

    if (missingTags.length > 0) {
      element.append(`\n  ${missingTags.join("\n  ")}\n`, { html: true });
    }
  }
}

export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);
  const response = await next();

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  const rawGuest = (url.searchParams.get("name") || url.searchParams.get("Ten") || "").trim();
  const siteName = "Save The Date — Văn Dưỡng & Thu Thuỷ";
  const title = rawGuest
    ? `Thiệp Mời ${rawGuest} — Văn Dưỡng & Thu Thuỷ`
    : siteName;
  const description = rawGuest
    ? `Trân trọng kính mời ${rawGuest} tới chung vui cùng Văn Dưỡng & Thu Thuỷ (16–17.01.2027).`
    : "Trân trọng kính mời bạn tới chung vui cùng Văn Dưỡng & Thu Thuỷ (16–17.01.2027).";
  const imageUrl = `${url.origin}/anh-bia.jpg`;
  const pageUrl = url.toString();

  const map = new Map([
    ["prop:og:type", "website"],
    ["prop:og:locale", "vi_VN"],
    ["prop:og:site_name", siteName],
    ["prop:og:url", pageUrl],
    ["prop:og:title", title],
    ["prop:og:description", description],
    ["prop:og:image", imageUrl],
    ["prop:og:image:secure_url", imageUrl],
    ["prop:og:image:type", "image/jpeg"],
    ["prop:og:image:width", "1200"],
    ["prop:og:image:height", "630"],
    ["name:twitter:card", "summary_large_image"],
    ["name:twitter:title", title],
    ["name:twitter:description", description],
    ["name:twitter:image", imageUrl]
  ]);

  const seen = new Set();
  const ogData = { title, description, imageUrl, pageUrl, siteName, map, seen };
  const updater = new HeadMetaUpdater(ogData);
  const appender = new HeadMetaAppender(ogData);

  const rewritten = new HTMLRewriter()
    .on("head meta", {
      element(el) {
        const prop = el.getAttribute("property");
        const nameAttr = el.getAttribute("name");
        const key = prop ? `prop:${prop}` : (nameAttr ? `name:${nameAttr}` : "");
        if (key && map.has(key)) {
          el.setAttribute("content", map.get(key));
          seen.add(key);
        }
        updater.element(el);
      }
    })
    .on("head", appender)
    .transform(response);

  return new Response(rewritten.body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers)
  });
}
