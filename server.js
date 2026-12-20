const http = require("node:http"),
  fs = require("node:fs");
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  svg: "image/svg+xml",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
http
  .createServer((req, res) => {
    const name = req.url.split("?")[0].slice(1) || "index.html";
    if (!/^[\w.-]+$/.test(name) || !types[name.split(".").pop()])
      return res.writeHead(404).end();
    fs.readFile("dist/" + name, (err, data) =>
      err
        ? res.writeHead(404).end()
        : res
            .writeHead(200, { "Content-Type": types[name.split(".").pop()] })
            .end(data),
    );
  })
  .listen(8031, "127.0.0.1", () => console.log("http://127.0.0.1:8031/"));
