const http = require("http");
const { exec } = require("child_process");
const os = require("os");
const si = require("systeminformation");

const PORT = 3000;

// Get local IP
const getIPv4 = () => {
  return os.networkInterfaces()?.en0?.find((item) => item.family === "IPv4")
    .address;
};

// Send JSON helper
const sendJSON = (res, data) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
};

// Send text helper
const sendText = (res, text, status = 200) => {
  res.writeHead(status, { "Content-Type": "text/plain" });
  res.end(text);
};

const server = http.createServer(async (req, res) => {
  const url = req.url;

  // =============================
  //  GET MAC SYSTEM INFORMATION
  // =============================
  if (url === "/mac-info") {
    try {
      const system = await si.system();
      const osInfo = await si.osInfo();
      const mem = await si.mem();
      const battery = await si.battery().catch(() => null);

      return sendJSON(res, {
        version: system.version,
        manufacturer: system.manufacturer,
        os: `${osInfo.distro} ${osInfo.release}`,
        memory: {
          total: mem.total,
          used: mem.used,
          free: mem.free,
        },
        battery: battery
          ? {
              percent: battery.percent,
              isCharging: battery.ischarging,
            }
          : null,
        ip: getIPv4(),
      });
    } catch (err) {
      return sendText(res, "Error getting system info: " + err.message, 500);
    }
  }

  // =============================
  //       VOLUME CONTROLS
  // =============================
  if (url.startsWith("/volume")) {
    if (url.includes("up")) {
      exec(
        "osascript -e 'set volume output volume ((output volume of (get volume settings)) + 10)'"
      );
    } else if (url.includes("down")) {
      exec(
        "osascript -e 'set volume output volume ((output volume of (get volume settings)) - 10)'"
      );
    } else if (url.includes("mute")) {
      exec("osascript -e 'set volume output muted true'");
    } else if (url.includes("unmute")) {
      exec("osascript -e 'set volume output muted false'");
    } else {
      const match = url.match(/\/volume\/(\d{1,3})/);
      const volume = match ? parseInt(match[1]) : null;

      if (volume !== null && volume >= 0 && volume <= 100) {
        exec(`osascript -e 'set volume output volume ${volume}'`);
      } else {
        return sendText(res, "Invalid volume number (0–100 expected)", 400);
      }
    }

    return sendText(res, "OK");
  }

  // =============================
  //      NOT FOUND ROUTES
  // =============================
  sendText(res, "Not Found", 404);
});

server.listen(PORT, () => {
  console.log(`Server running at http://${getIPv4()}:${PORT}`);
});
