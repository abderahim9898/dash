import path from "path";
import { fileURLToPath } from "url";
import "dotenv/config";
import * as express from "express";
import express__default from "express";
import cors from "cors";
const handleDemo = (req, res) => {
  const response = {
    message: "Hello from Express server"
  };
  res.status(200).json(response);
};
const handleWorkforceData = async (_req, res) => {
  try {
    console.log("Workforce endpoint called");
    const googleScriptUrl = "https://script.google.com/macros/s/AKfycbwnhwQ6b59cGeK4Fi8KpO9yBAb6AuERQ2JpXlEvScg4u1NhZyPo48xAdNrqKtv18hAwNA/exec";
    console.log("Fetching from:", googleScriptUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15e3);
    const response = await fetch(googleScriptUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      },
      signal: controller.signal
    });
    clearTimeout(timeout);
    console.log("Response status:", response.status);
    if (!response.ok) {
      throw new Error(`Google Script returned ${response.status}`);
    }
    const data = await response.json();
    console.log("Data fetched successfully, records:", Array.isArray(data) ? data.length : "unknown");
    res.json(data);
  } catch (error) {
    console.error("Error fetching workforce data:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error details:", errorMessage);
    res.status(500).json({
      error: "Failed to fetch workforce data",
      message: errorMessage
    });
  }
};
const GOOGLE_SCRIPT_URL$1 = "https://script.google.com/macros/s/AKfycbynn0NtjrdC1U2cf0IevblQmFeaEyZoX9CexWQQfe9A4c7WgwVYc233i7KE7fc95IpLKg/exec";
const tryFetch$1 = async (url, attempt = 1) => {
  let timeout = null;
  try {
    console.log(`
=== ATTEMPT ${attempt} ===`);
    console.log(`URL: ${url}`);
    console.log(`Time: ${(/* @__PURE__ */ new Date()).toISOString()}`);
    const controller = new AbortController();
    timeout = setTimeout(() => {
      console.warn(`Attempt ${attempt}: Request timed out after 30 seconds`);
      controller.abort();
    }, 3e4);
    const fetchStart = Date.now();
    console.log(`Starting fetch...`);
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache"
      },
      signal: controller.signal
    });
    const fetchDuration = Date.now() - fetchStart;
    if (timeout) clearTimeout(timeout);
    console.log(`✓ Response received in ${fetchDuration}ms`);
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log(`Content-Type: ${response.headers.get("content-type")}`);
    console.log(`Content-Length: ${response.headers.get("content-length")}`);
    return response;
  } catch (error) {
    if (timeout) clearTimeout(timeout);
    if (error instanceof Error) {
      console.error(`✗ Attempt ${attempt} failed - ${error.name}: ${error.message}`);
      if (error.name === "AbortError") {
        console.error("  └─ Request was aborted (timeout or cancelled)");
      }
    } else {
      console.error(`✗ Attempt ${attempt} failed - ${String(error)}`);
    }
    return null;
  }
};
const handleAttendanceData = async (req, res) => {
  try {
    console.log("\n╔════════════════════════════════════════════════════╗");
    console.log("║  Starting Attendance Data Fetch Request            ║");
    console.log("╚══════════════════════════════════���═════════════════╝");
    console.log(`Client IP: ${req.ip}`);
    console.log(`Request Time: ${(/* @__PURE__ */ new Date()).toISOString()}`);
    console.log(`User Agent: ${req.get("user-agent")}`);
    let response = null;
    const maxRetries = 3;
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      response = await tryFetch$1(GOOGLE_SCRIPT_URL$1, attempt);
      if (response && response.ok) {
        console.log(`
✓ SUCCESS on attempt ${attempt}`);
        break;
      }
      if (response && !response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
      }
      if (attempt < maxRetries) {
        const waitTime = 3e3 * attempt;
        console.log(`Waiting ${waitTime}ms before attempt ${attempt + 1}...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
    if (!response) {
      console.error("\n✗ FATAL: All fetch attempts failed - no response received");
      console.error(`Last error: ${lastError?.message || "Unknown"}`);
      console.error(`
Diagnostics:`);
      console.error(`  - URL: ${GOOGLE_SCRIPT_URL$1}`);
      console.error(`  - Environment: Node.js ${process.version}`);
      console.error(`  - Network: Check server internet connectivity`);
      return res.status(503).json({
        error: "Service temporarily unavailable",
        details: "Unable to reach the data source after multiple attempts. The server may have network connectivity issues.",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        attempts: maxRetries
      });
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => "(unable to read response body)");
      console.error(`
✗ Response not OK - Status: ${response.status}`);
      console.error(`Response body (first 500 chars): ${errorText.substring(0, 500)}`);
      return res.status(response.status).json({
        error: `Data source error: ${response.status}`,
        details: response.statusText,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      console.error("\n✗ Failed to parse JSON response");
      console.error(`Error: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
      return res.status(500).json({
        error: "Invalid response format",
        details: "Server returned non-JSON data"
      });
    }
    if (!Array.isArray(data) || data.length === 0) {
      console.error("\n�� Invalid data format: not an array or empty");
      return res.status(400).json({
        error: "Invalid data format",
        details: "Expected array with at least one row"
      });
    }
    console.log(`
✓ COMPLETE: Successfully retrieved ${data.length} rows`);
    console.log(`First row (header): ${JSON.stringify(data[0]?.slice(0, 5) || "N/A")}`);
    res.json(data);
  } catch (error) {
    console.error("\n✗ EXCEPTION in handleAttendanceData:");
    console.error(error);
    res.status(500).json({
      error: "Server error",
      details: error instanceof Error ? error.message : "Unknown error",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
};
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwmJKq8bSLbjcrgClRrLizCcZuftV9DmKsTpJxBoQ63THrtmkjV5UQd0WVDZnw51tytXg/exec";
const tryFetch = async (url, attempt = 1) => {
  let timeout = null;
  try {
    console.log(`
=== ATTEMPT ${attempt} ===`);
    console.log(`URL: ${url}`);
    console.log(`Time: ${(/* @__PURE__ */ new Date()).toISOString()}`);
    const controller = new AbortController();
    timeout = setTimeout(() => {
      console.warn(`Attempt ${attempt}: Request timed out after 120 seconds`);
      controller.abort();
    }, 12e4);
    const fetchStart = Date.now();
    console.log(`Starting fetch...`);
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Cache-Control": "no-cache",
        "Pragma": "no-cache"
      },
      signal: controller.signal
    });
    const fetchDuration = Date.now() - fetchStart;
    if (timeout) clearTimeout(timeout);
    console.log(`✓ Response received in ${fetchDuration}ms`);
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log(`Content-Type: ${response.headers.get("content-type")}`);
    console.log(`Content-Length: ${response.headers.get("content-length")}`);
    return response;
  } catch (error) {
    if (timeout) clearTimeout(timeout);
    if (error instanceof Error) {
      console.error(`✗ Attempt ${attempt} failed - ${error.name}: ${error.message}`);
      if (error.name === "AbortError") {
        console.error("  └─ Request was aborted (timeout or cancelled)");
      }
    } else {
      console.error(`✗ Attempt ${attempt} failed - ${String(error)}`);
    }
    return null;
  }
};
const handlePerformanceData = async (req, res) => {
  try {
    console.log("\n╔════════════════════════════════════════════════════╗");
    console.log("║  Starting Performance Data Fetch Request           ║");
    console.log("╚════════════════════════════════════════════════════╝");
    console.log(`Client IP: ${req.ip}`);
    console.log(`Request Time: ${(/* @__PURE__ */ new Date()).toISOString()}`);
    console.log(`User Agent: ${req.get("user-agent")}`);
    let response = null;
    const maxRetries = 3;
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      response = await tryFetch(GOOGLE_SCRIPT_URL, attempt);
      if (response && response.ok) {
        console.log(`
✓ SUCCESS on attempt ${attempt}`);
        break;
      }
      if (response && !response.ok) {
        lastError = new Error(`HTTP ${response.status}`);
      }
      if (attempt < maxRetries) {
        const waitTime = 3e3 * attempt;
        console.log(`Waiting ${waitTime}ms before attempt ${attempt + 1}...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
    if (!response) {
      console.error("\n✗ FATAL: All fetch attempts failed - no response received");
      console.error(`Last error: ${lastError?.message || "Unknown"}`);
      console.error(`
Diagnostics:`);
      console.error(`  - URL: ${GOOGLE_SCRIPT_URL}`);
      console.error(`  - Environment: Node.js ${process.version}`);
      console.error(`  - Network: Check server internet connectivity`);
      return res.status(503).json({
        error: "Service temporarily unavailable",
        details: "Unable to reach the data source after multiple attempts. The server may have network connectivity issues.",
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        attempts: maxRetries
      });
    }
    if (!response.ok) {
      const errorText = await response.text().catch(() => "(unable to read response body)");
      console.error(`
✗ Response not OK - Status: ${response.status}`);
      console.error(`Response body (first 500 chars): ${errorText.substring(0, 500)}`);
      return res.status(response.status).json({
        error: `Data source error: ${response.status}`,
        details: response.statusText,
        timestamp: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      console.error("\n✗ Failed to parse JSON response");
      console.error(`Error: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
      return res.status(500).json({
        error: "Invalid response format",
        details: "Server returned non-JSON data"
      });
    }
    if (!Array.isArray(data) || data.length === 0) {
      console.error("\n✗ Invalid data format: not an array or empty");
      return res.status(400).json({
        error: "Invalid data format",
        details: "Expected array with at least one row"
      });
    }
    console.log(`
✓ COMPLETE: Successfully retrieved ${data.length} rows`);
    console.log(`First row (header): ${JSON.stringify(data[0]?.slice(0, 5) || "N/A")}`);
    res.json(data);
  } catch (error) {
    console.error("\n✗ EXCEPTION in handlePerformanceData:");
    console.error(error);
    res.status(500).json({
      error: "Server error",
      details: error instanceof Error ? error.message : "Unknown error",
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
};
const handleTurnoverData = async (_req, res) => {
  try {
    console.log("\n╔════════════════════════════════════════════════════╗");
    console.log("║  Starting Turnover Data Fetch Request            ║");
    console.log("╚════════════════════════════════════════════════════╝");
    console.log("Request Time:", (/* @__PURE__ */ new Date()).toISOString());
    const googleScriptUrl = "https://script.google.com/macros/s/AKfycbzZ0hXQqn0Io7kwHky_c73CI3IswwZHY2iz5BtmVFlVCdfaWXbJln6GbEPeVf6NZ4a1/exec";
    console.log("Fetching from:", googleScriptUrl);
    const controller = new AbortController();
    const timeoutMs = 45e3;
    const timeout = setTimeout(() => {
      console.log("Request timeout triggered after", timeoutMs, "ms");
      controller.abort();
    }, timeoutMs);
    const startTime = Date.now();
    console.log("Starting fetch...");
    const response = await fetch(googleScriptUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      },
      signal: controller.signal
    });
    clearTimeout(timeout);
    const duration = Date.now() - startTime;
    console.log("✓ Response received in", duration + "ms");
    console.log("Response status:", response.status, response.statusText);
    if (!response.ok) {
      throw new Error(`Google Script returned ${response.status} ${response.statusText}`);
    }
    const data = await response.json();
    console.log("✓ Data fetched successfully, records:", Array.isArray(data) ? data.length : "unknown");
    if (Array.isArray(data) && data.length > 1) {
      console.log("✓ First row (header):", data[0]);
      console.log("✓ SUCCESS on attempt 1");
      console.log("✓ COMPLETE: Successfully retrieved", data.length - 1, "rows");
    }
    res.json(data);
  } catch (error) {
    console.error("\n✗ EXCEPTION in handleTurnoverData:");
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error details:", errorMessage);
    res.status(500).json({
      error: "Failed to fetch turnover data",
      message: errorMessage,
      data: []
    });
  }
};
async function handleAdminAuth(_req, res) {
  try {
    const googleSheetUrl = "https://script.google.com/macros/s/AKfycbwHvky0ULsONJ-lvYRSlX5sPAhiTu1LwqSWFlaaK2ch_mxkJJx-MRte4p7Haq0ZIg4/exec";
    const response = await fetch(googleSheetUrl, {
      headers: {
        "Accept": "application/json"
      }
    });
    if (!response.ok) {
      console.error(
        `Google Sheets API returned status ${response.status}: ${response.statusText}`
      );
      return res.status(response.status).json({
        error: "Failed to fetch authentication data",
        status: response.status,
        statusText: response.statusText
      });
    }
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      const text = await response.text();
      console.error(
        `Unexpected content type from Google Sheets: ${contentType}. Response: ${text.substring(0, 200)}`
      );
      return res.status(500).json({
        error: "Invalid response format from Google Sheets",
        receivedContentType: contentType
      });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Admin auth error:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
async function handleGoogleSheetsUpload(req, res) {
  try {
    const { googleScriptUrl, ...payload } = req.body;
    if (!googleScriptUrl) {
      return res.status(400).json({
        error: "googleScriptUrl is required"
      });
    }
    const response = await fetch(googleScriptUrl, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify(payload)
    });
    const contentType = response.headers.get("content-type");
    let responseData;
    if (contentType && contentType.includes("application/json")) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }
    if (!response.ok) {
      console.error(
        `Google Sheets API returned status ${response.status}:`,
        responseData
      );
      return res.status(response.status).json({
        error: "Failed to upload to Google Sheets",
        details: responseData
      });
    }
    res.json(responseData);
  } catch (error) {
    console.error("Google Sheets upload error:", error);
    res.status(500).json({
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}
const handleRecruitmentData = async (_req, res) => {
  const maxRetries = 3;
  const retryDelay = 1e3;
  const attemptFetch = async (attempt) => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => {
        console.warn(`Recruitment fetch timeout triggered (attempt ${attempt})`);
        controller.abort();
      }, 35e3);
      const googleScriptUrl = "https://script.google.com/macros/s/AKfycbyjlSMF3hCNzt9Ifa_jox3NdRAlfHzNYwzaZtdvoZ7YKYY4qyOKQ45M4rdZtX4ryJTu/exec";
      console.log(`Recruitment attempt ${attempt}: Fetching from Google Script...`);
      const response = await fetch(googleScriptUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        signal: controller.signal
      });
      clearTimeout(timeout);
      return response;
    } catch (fetchError) {
      if (fetchError instanceof Error && fetchError.name === "AbortError") {
        console.warn(`Recruitment fetch timeout on attempt ${attempt}`);
        return null;
      }
      console.error(`Recruitment fetch network error on attempt ${attempt}:`, fetchError);
      throw fetchError;
    }
  };
  try {
    console.log("Recruitment endpoint called");
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    let response = null;
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      response = await attemptFetch(attempt);
      if (response) {
        console.log(
          `Recruitment attempt ${attempt} success - Status: ${response.status}, Content-Type: ${response.headers.get("content-type")}`
        );
        break;
      }
      if (attempt < maxRetries) {
        console.log(`Recruitment retry in ${retryDelay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
      }
    }
    if (!response) {
      console.error("All recruitment fetch attempts failed");
      return res.status(504).json({
        error: "Gateway Timeout",
        message: "Failed to fetch recruitment data after multiple attempts"
      });
    }
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Google Script error response:", errorText);
      throw new Error(`Google Script returned ${response.status}`);
    }
    const data = await response.json();
    console.log("Data fetched successfully, records:", Array.isArray(data) ? data.length : "unknown");
    res.status(200).json(data);
  } catch (error) {
    console.error("Error fetching recruitment data:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error details:", errorMessage);
    res.status(500).json({
      error: "Failed to fetch recruitment data",
      message: errorMessage
    });
  }
};
const handleSortieData = async (_req, res) => {
  try {
    console.log("Sortie endpoint called");
    const googleScriptUrl = "https://script.google.com/macros/s/AKfycbwUke_wNtq7o6ErgQeXIxN1As9ccVSfqJqXfLq3bKcUZN3TWt6LtYaHay9QGGtM2Hw7/exec";
    console.log("Fetching from:", googleScriptUrl);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15e3);
    const response = await fetch(googleScriptUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      },
      signal: controller.signal
    });
    clearTimeout(timeout);
    console.log("Response status:", response.status);
    if (!response.ok) {
      throw new Error(`Google Script returned ${response.status}`);
    }
    const data = await response.json();
    console.log("Data fetched successfully, records:", Array.isArray(data) ? data.length : "unknown");
    res.json(data);
  } catch (error) {
    console.error("Error fetching sortie data:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error details:", errorMessage);
    res.status(500).json({
      error: "Failed to fetch sortie data",
      message: errorMessage
    });
  }
};
function createServer() {
  const app2 = express__default();
  app2.use(cors());
  app2.use(express__default.json());
  app2.use(express__default.urlencoded({ extended: true }));
  app2.get("/health", (_req, res) => {
    res.json({ status: "ok", timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  });
  app2.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });
  app2.get("/api/demo", handleDemo);
  app2.get("/api/workforce", handleWorkforceData);
  app2.get("/api/attendance", handleAttendanceData);
  app2.get("/api/performance", handlePerformanceData);
  app2.get("/api/turnover", handleTurnoverData);
  app2.get("/api/recruitment", handleRecruitmentData);
  app2.get("/api/sortie", handleSortieData);
  app2.get("/api/admin/auth", handleAdminAuth);
  app2.post("/api/admin/upload", handleGoogleSheetsUpload);
  return app2;
}
const app = createServer();
const port = process.env.PORT || 3e3;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, "../spa");
app.use(express.static(distPath));
app.get("*", (req, res) => {
  if (req.path.startsWith("/api/") || req.path.startsWith("/health")) {
    return res.status(404).json({ error: "API endpoint not found" });
  }
  res.sendFile(path.join(distPath, "index.html"));
});
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`🚀 Fusion Starter server running on port ${port}`);
  console.log(`📱 Frontend: http://0.0.0.0:${port}`);
  console.log(`🔧 API: http://0.0.0.0:${port}/api`);
  console.log(`📁 Serving static files from: ${distPath}`);
  {
    console.log(`✅ Production mode enabled`);
  }
});
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`❌ Port ${port} is already in use`);
  } else {
    console.error(`❌ Server error:`, err);
  }
  process.exit(1);
});
process.on("SIGTERM", () => {
  console.log("🛑 Received SIGTERM, shutting down gracefully");
  server.close(() => {
    console.log("✅ Server closed");
    process.exit(0);
  });
});
process.on("SIGINT", () => {
  console.log("🛑 Received SIGINT, shutting down gracefully");
  server.close(() => {
    console.log("✅ Server closed");
    process.exit(0);
  });
});
//# sourceMappingURL=node-build.mjs.map
