/*
 * JK Car back office - data layer. Talks straight to Supabase (REST, public anon key from config.js).
 * No login, so the tables need the open policies from supabase/supabase_backoffice_setup.sql.
 *
 * Rows keep the database column names, so the UI works on exactly what is stored.
 */
(function () {
  "use strict";

  var CFG = window.JKCAR_CONFIG || {};
  var TABLE = {
    car: "car_reservations",
    excursion: "excursion_reservations",
    airport: "airport_reservations",
    contact: "contact_submissions",
    carStatus: "car_status",
    notifications: "notifications"
  };

  function configured() { return !!(CFG.supabaseUrl && CFG.supabaseAnonKey); }

  /* ---------- Supabase REST ---------- */
  function rbase() { return CFG.supabaseUrl.replace(/\/$/, "") + "/rest/v1/"; }
  function rheaders(extra) {
    var h = { apikey: CFG.supabaseAnonKey, Authorization: "Bearer " + CFG.supabaseAnonKey, "Content-Type": "application/json" };
    Object.keys(extra || {}).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }
  function parse(r) {
    if (!r.ok) {
      return r.json().catch(function () { return {}; }).then(function (b) {
        throw new Error((b && (b.message || b.hint)) || ("HTTP " + r.status));
      });
    }
    return r.status === 204 ? [] : r.json();
  }
  function rGet(table) {
    var order = table === TABLE.carStatus ? "updated_at" : "created_at"; // car_status has no created_at
    return fetch(rbase() + table + "?select=*&order=" + order + ".desc&limit=2000", { headers: rheaders() }).then(parse);
  }
  /** Only unseen notifications are fetched: one dismissed in the database (seen_at set) never comes back. */
  function rGetUnseenNotifications() {
    return fetch(rbase() + TABLE.notifications + "?select=*&seen_at=is.null&order=created_at.desc&limit=100", { headers: rheaders() }).then(parse);
  }
  function rMarkSeen(ids) {
    var list = ids.map(function (i) { return encodeURIComponent(i); }).join(",");
    return fetch(rbase() + TABLE.notifications + "?id=in.(" + list + ")&seen_at=is.null", {
      method: "PATCH", headers: rheaders({ Prefer: "return=representation" }), body: JSON.stringify({ seen_at: new Date().toISOString() })
    }).then(parse).then(function (rows) {
      if (!rows || !rows.length) throw new Error("no-permission");
      return rows;
    });
  }
  function rPatch(table, col, val, patch) {
    return fetch(rbase() + table + "?" + col + "=eq." + encodeURIComponent(val), {
      method: "PATCH", headers: rheaders({ Prefer: "return=representation" }), body: JSON.stringify(patch)
    }).then(parse).then(function (rows) {
      if (!rows || !rows.length) throw new Error("no-permission");
      return rows[0];
    });
  }
  function rDelete(table, col, val) {
    return fetch(rbase() + table + "?" + col + "=eq." + encodeURIComponent(val), {
      method: "DELETE", headers: rheaders({ Prefer: "return=representation" })
    }).then(parse).then(function (rows) {
      if (!rows || !rows.length) throw new Error("no-permission");
      return true;
    });
  }
  function rInsert(table, row) {
    return fetch(rbase() + table, {
      method: "POST", headers: rheaders({ Prefer: "return=representation" }), body: JSON.stringify(row)
    }).then(function (r) {
      if (!r.ok) {
        return r.json().catch(function () { return {}; }).then(function (b) {
          var msg = (b && (b.message || b.hint)) || ("HTTP " + r.status);
          // booking_source column may not be migrated yet — retry without it.
          if (row && row.booking_source && /booking_source/i.test(msg)) {
            var fallback = {};
            Object.keys(row).forEach(function (k) { if (k !== "booking_source") fallback[k] = row[k]; });
            return rInsert(table, fallback);
          }
          throw new Error(msg);
        });
      }
      return r.status === 204 ? [] : r.json();
    }).then(function (rows) {
      if (!rows || !rows.length) throw new Error("no-permission");
      return rows[0];
    });
  }
  function rUpsertCarStatus(row) {
    return fetch(rbase() + TABLE.carStatus + "?on_conflict=car_id", {
      method: "POST", headers: rheaders({ Prefer: "resolution=merge-duplicates,return=representation" }), body: JSON.stringify(row)
    }).then(parse).then(function (rows) {
      if (!rows || !rows.length) throw new Error("no-permission");
      return rows[0];
    });
  }

  /* ---------- public API ---------- */
  /** Resolves { car, excursion, airport, contacts, carStatus, notifications, warnings:{key:msg} } */
  function loadAll() {
    var warnings = {};
    if (!configured()) {
      warnings.config = "Supabase n'est pas configuré (assets/jkcar/config.js).";
      return Promise.resolve({ car: [], excursion: [], airport: [], contacts: [], carStatus: {}, notifications: [], warnings: warnings });
    }
    function safe(key, table) {
      return rGet(table).catch(function (e) { warnings[key] = e.message; return []; });
    }
    return Promise.all([
      safe("car", TABLE.car), safe("excursion", TABLE.excursion), safe("airport", TABLE.airport),
      safe("contacts", TABLE.contact), safe("carStatus", TABLE.carStatus),
      rGetUnseenNotifications().catch(function (e) { warnings.notifications = e.message; return []; })
    ]).then(function (r) {
      var map = {};
      (r[4] || []).forEach(function (row) { map[String(row.car_id)] = row; });
      return { car: r[0], excursion: r[1], airport: r[2], contacts: r[3], carStatus: map, notifications: r[5] || [], warnings: warnings };
    });
  }

  function updateReservation(kind, id, patch) { return rPatch(TABLE[kind], "id", id, patch); }
  function createReservation(kind, row) { return rInsert(TABLE[kind], row); }
  function markNotificationsSeen(ids) {
    ids = [].concat(ids || []).filter(Boolean);
    return ids.length ? rMarkSeen(ids) : Promise.resolve([]);
  }
  function updateContact(id, patch) { return rPatch(TABLE.contact, "id", id, patch); }
  function deleteContact(id) { return rDelete(TABLE.contact, "id", id); }
  function setCarStatus(carId, data) {
    return rUpsertCarStatus({
      car_id: String(carId),
      status: data.status,
      note: data.note || null,
      until: data.until || null,
      updated_at: new Date().toISOString()
    });
  }

  window.BO_DATA = {
    TABLE: TABLE,
    configured: configured,
    loadAll: loadAll,
    updateReservation: updateReservation,
    createReservation: createReservation,
    markNotificationsSeen: markNotificationsSeen,
    updateContact: updateContact,
    deleteContact: deleteContact,
    setCarStatus: setCarStatus
  };
})();
