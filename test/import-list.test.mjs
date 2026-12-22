import assert from "node:assert/strict";
import { parseList } from "../web/import-list.js";
const one = (t) => parseList(t, "Property manager").rows[0];
const row = (name, email, grp = "Property manager", company = null) => ({ name, email, grp, company });

assert.deepEqual(one("Jane Smith, Jane@Example.com"), row("Jane Smith", "jane@example.com"));
assert.deepEqual(one("Tom Lee, tom@example.com, Owner, Oak Street LLC"), row("Tom Lee", "tom@example.com", "Owner", "Oak Street LLC"));
// A blank group must not push the company into the group column.
assert.deepEqual(one("Tom Lee, tom@example.com, , Oak Street LLC"), row("Tom Lee", "tom@example.com", "Property manager", "Oak Street LLC"));
// Commas inside spreadsheet cells and quoted cells stay together.
assert.deepEqual(one("Smith, Jane\tjane@example.com\tOwner\tOak Street, LLC"), row("Smith, Jane", "jane@example.com", "Owner", "Oak Street, LLC"));
assert.deepEqual(one('Tom Lee, tom@example.com, Owner, "Oak Street, LLC"'), row("Tom Lee", "tom@example.com", "Owner", "Oak Street, LLC"));
// No email.
assert.deepEqual(one("Jane Smith"), row("Jane Smith", null));
assert.deepEqual(one("Jane Smith, Owner"), row("Jane Smith", null, "Owner"));
assert.deepEqual(one("Jane Smith\t\tOwner\tOak"), row("Jane Smith", null, "Owner", "Oak"));
// Email first, and "Name <email>".
assert.deepEqual(one("jane@example.com, Jane Smith, Owner"), row("Jane Smith", "jane@example.com", "Owner"));
assert.deepEqual(one("Jane Smith <jane@example.com>, Owner"), row("Jane Smith", "jane@example.com", "Owner"));
// Header row is skipped; problems are reported by line number.
assert.equal(parseList("Name\tEmail\nJane\tj@x.com", "").rows.length, 1);
assert.deepEqual(parseList("Jane, j@x.com\n\n, t@x.com\nBob, bob@", ""), { rows: [row("Jane", "j@x.com", "Other")], noName: [3], badEmail: [4] });
console.log("import list ok");
