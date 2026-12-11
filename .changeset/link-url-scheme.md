---
'@viron/app': patch
---

Only render external `Link` targets as links when the URL uses an allowed scheme (http, https, mailto); other values are rendered without `href`.
