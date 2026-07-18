import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the YardSignal prototype", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>YardSignal Ops \| Facility Intelligence Operations Prototype<\/title>/i);
  assert.match(html, /YardSignal/);
  assert.match(html, /Today(?:&apos;|&#x27;|')s operating board/);
  assert.match(html, /Mesa Heavy Equipment Works \(Fictional\)/);
  assert.match(html, /Facilities/);
  assert.match(html, /Acquisitions/);
  assert.match(html, /Review queue/);
  assert.match(html, /Signal ledger/);
  assert.match(html, /Controlled exports/);
  assert.match(html, /Visible inventory is observed\. Production is modeled\./);
  assert.match(html, /Operations prototype/);
  assert.match(html, /Fictional demo data/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
});
