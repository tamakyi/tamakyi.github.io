// Cloudflare Pages 高级模式 Worker
// 背景：Cloudflare Pages 的 Route matching 会强制把 /xxx.html 308 重定向到 /xxx，
//       且该行为无法通过配置关闭，vercel.json 在 Pages 上完全不生效。
// 作用：在 308 发生之前拦截 .html 请求，内部取无后缀（或 index）静态资源并原样
//       以 200 返回，浏览器地址栏因此保留 .html 后缀。
export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        const pathname = url.pathname;

        // 目录索引页统一收敛到目录地址，避免 /en/index.html、/index.html 等重复地址
        if (pathname.endsWith("/index.html")) {
            url.pathname = pathname.slice(0, -"index.html".length) || "/";
            return Response.redirect(url.toString(), 308);
        }

        if (pathname.endsWith(".html")) {
            // 去掉 .html 后内部取资源：Pages 的 ASSETS 绑定会按无后缀路径匹配到
            // 同名 .html 静态文件并返回 200，不会再触发对外的 308 跳转。
            const assetUrl = new URL(url.toString());
            assetUrl.pathname = pathname.slice(0, -".html".length);
            const assetRequest = new Request(assetUrl.toString(), request);
            try {
                return await env.ASSETS.fetch(assetRequest);
            } catch (err) {
                // 极端情况下回退到原始请求，避免返回 500
                return env.ASSETS.fetch(request);
            }
        }

        return env.ASSETS.fetch(request);
    },
};
