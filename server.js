const express = require("express");
const fs = require("fs");
const axios = require("axios");

const app = express();
const PORT = 3000;

// 🔹 Fonction pour récupérer IP propre
function getIP(req) {
  let ip =
    req.headers["x-forwarded-for"]?.split(",")[0] ||
    req.socket.remoteAddress ||
    "";

  // Nettoyage IPv6 localhost
  if (ip === "::ffff:127.0.0.1") ip = "127.0.0.1";

  return ip;
}

// 🔹 Page principale (log visite)
app.get("/", async (req, res) => {
  try {
    const ip = getIP(req);

    let geo = {
      country: "local",
      city: "local",
      isp: "local",
    };

    // 🔹 Si ce n'est pas localhost → API géoloc
    const isLocal =
      ip === "::1" ||
      ip === "127.0.0.1" ||
      ip === "::ffff:127.0.0.1";

    if (!isLocal) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip}`
        );

        if (response.data && response.data.status === "success") {
          geo = response.data;
        }
      } catch (err) {
        geo = {
          country: "unknown",
          city: "unknown",
          isp: "unknown",
        };
      }
    }

    // 🔹 Log format
    const log = `
IP: ${ip}
Pays: ${geo.country}
Ville: ${geo.city}
ISP: ${geo.isp || "unknown"}
Date: ${new Date().toISOString()}
-----------------------------
`;

    fs.appendFileSync("logs.txt", log);

    res.send(`
      <h1>Site OK 👍</h1>
      <p>Votre visite a été enregistrée</p>
      <a href="/logs.html">Voir les logs</a>
    `);
  } catch (e) {
    console.error(e);
    res.send("Erreur serveur");
  }
});

// 🔹 API logs brut
app.get("/api/logs", (req, res) => {
  try {
    const data = fs.readFileSync("logs.txt", "utf8");
    res.send(data);
  } catch {
    res.send("Aucun log");
  }
});

// 🔹 Page HTML logs
app.get("/logs.html", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Logs visiteurs</title>
      <style>
        body {
          font-family: Arial;
          background: #111;
          color: #0f0;
          padding: 20px;
        }
        pre {
          background: #000;
          padding: 15px;
          border: 1px solid #0f0;
          white-space: pre-wrap;
        }
        a {
          color: #0f0;
        }
      </style>
    </head>
    <body>
      <h1>📜 Logs visiteurs</h1>
      <a href="/">← Retour</a>
      <pre id="logs">Chargement...</pre>

      <script>
        fetch("/api/logs")
          .then(res => res.text())
          .then(data => {
            document.getElementById("logs").innerText = data;
          });
      </script>
    </body>
    </html>
  `);
});

// 🔹 Start serveur
app.listen(PORT, () => {
  console.log(`Serveur lancé : http://localhost:${PORT}`);
});