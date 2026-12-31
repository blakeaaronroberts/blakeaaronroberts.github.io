// Aftercurrent's snapshot dialog: named copies in IndexedDB on this device, and JSON files. Browser only.
import { S, fill } from "./toys/aftercurrent/strings.js";
import { save, validate } from "./aftercurrent-model.js";
/** Wire the dialog. `capture` resolves to the current worlds; `load` receives validated ones. */
export function storage($, capture, load) {
  let db;
  async function request(method, ...args) {
    if (!db) {
      db = await new Promise((resolve, reject) => {
        const open = indexedDB.open("aftercurrent", 1);
        open.onupgradeneeded = () => open.result.createObjectStore("snapshots");
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
    }
    return new Promise((resolve, reject) => {
      let tx = db.transaction("snapshots", "readwrite"),
        q = tx.objectStore("snapshots")[method](...args);
      tx.oncomplete = () => resolve(q.result);
      tx.onabort = () => reject(tx.error || Error("Storage unavailable"));
    });
  }
  const action = (id, fn) =>
    $(id).onclick = async () => {
      try {
        $("fileStatus").textContent = "";
        await fn();
      } catch (e) {
        $("fileStatus").textContent = e.message;
      }
    };
  const name = () => {
    let s = $("name").value.trim();
    if (!s) throw Error("Enter a name");
    return s;
  };
  async function refresh(key) {
    $("saved").replaceChildren(
      ...(await request("getAllKeys")).map((x) => new Option(x, x)),
    );
    if (key) $("saved").value = key;
  }
  action("files", async () => {
    $("storage").showModal();
    await refresh();
  });
  action("save", async () => {
    let key = name(), data = save(await capture(), key);
    if (await request("get", key) && !confirm(fill(S.storage.replace, { name: key }))) return;
    await request("put", data, key);
    await refresh(key);
    $("fileStatus").textContent = S.storage.saved;
  });
  for (let id of ["restore", "delete", "duplicate", "rename"]) {
    action(id, async () => {
      let key = $("saved").value;
      if (!key) {
        throw Error("Select a snapshot");
      }
      if (id === "delete") {
        if (confirm(fill(S.storage.delete, { name: key }))) await request("delete", key);
        return refresh();
      }
      let data = await request("get", key);
      if (id === "restore") {
        load(validate(data));
        $("storage").close();
        return;
      }
      data.name = name();
      await request("add", data, data.name);
      if (id === "rename") await request("delete", key);
      await refresh(data.name);
    });
  }
  action("export", async () => {
    let data = save(await capture(), name());
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
    );
    a.download = "aftercurrent.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
  action("import", () => $("upload").click());
  $("upload").onchange = async (e) => {
    try {
      let f = e.target.files[0];
      if (!f) return;
      if (f.size > 24000000) throw Error("Snapshot too large");
      let data = JSON.parse(await f.text());
      load(validate(data));
      $("name").value = data.name;
      $("storage").close();
    } catch (err) {
      $("fileStatus").textContent = err.message;
    } finally {
      e.target.value = "";
    }
  };
}
