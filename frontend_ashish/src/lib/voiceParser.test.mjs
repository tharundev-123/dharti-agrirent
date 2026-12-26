import assert from "node:assert/strict";
import { test } from "node:test";
import { parseVoiceBooking } from "./voiceParser.ts";

// Fixed local reference date: Saturday, 2026-12-26
const REF = new Date(2026, 11, 26, 10, 0, 0);

test("requested Hinglish test: Mujhe kal teen acre ke liye rotavator chahiye.", () => {
  const result = parseVoiceBooking("Mujhe kal teen acre ke liye rotavator chahiye.", REF);
  assert.equal(result.machineType, "tractor");
  assert.equal(result.area, 3);
  assert.equal(result.unit, "acre");
  assert.equal(result.date, "2026-12-27");
  assert.equal(result.needsBighaConfirmation, false);
  assert.deepEqual(result.missing, []);
});

test("Hindi Devanagari input with एकड़ and कल does not break on एक prefix", () => {
  const result = parseVoiceBooking("कल ट्रैक्टर से 4 एकड़ जुताई", REF);
  assert.equal(result.machineType, "tractor");
  assert.equal(result.area, 4);
  assert.equal(result.unit, "acre");
  assert.equal(result.date, "2026-12-27");
  assert.equal(result.needsBighaConfirmation, false);
});

test("Devanagari digits and Hindi number words (ढाई / साढ़े तीन)", () => {
  const r1 = parseVoiceBooking("परसों सीड ड्रिल ३ एकड़", REF);
  assert.equal(r1.machineType, "seed_drill");
  assert.equal(r1.area, 3);
  assert.equal(r1.unit, "acre");
  assert.equal(r1.date, "2026-12-28");

  const r2 = parseVoiceBooking("aaj harvester dhai acre", REF);
  assert.equal(r2.machineType, "harvester");
  assert.equal(r2.area, 2.5);
  assert.equal(r2.unit, "acre");
  assert.equal(r2.date, "2026-12-26");

  const r3 = parseVoiceBooking("कल साढ़े तीन एकड़ रोटावेटर", REF);
  assert.equal(r3.machineType, "tractor");
  assert.equal(r3.area, 3.5);
  assert.equal(r3.unit, "acre");
  assert.equal(r3.date, "2026-12-27");
});

test("bigha is preserved as bigha and flagged for staff confirmation (no conversion)", () => {
  const result = parseVoiceBooking("parso seed drill 5 bigha", REF);
  assert.equal(result.machineType, "seed_drill");
  assert.equal(result.area, 5);
  assert.equal(result.unit, "bigha");
  assert.equal(result.date, "2026-12-28");
  assert.equal(result.needsBighaConfirmation, true);
});

test("hours, days, straw reaper, small tool, explicit dates, and weekdays", () => {
  const r1 = parseVoiceBooking("28 dec straw reaper 2 ghante", REF);
  assert.equal(r1.machineType, "straw_reaper");
  assert.equal(r1.area, 2);
  assert.equal(r1.unit, "hour");
  assert.equal(r1.date, "2026-12-28");

  const r2 = parseVoiceBooking("somwar sprayer 2 din", REF);
  assert.equal(r2.machineType, "small_tool");
  assert.equal(r2.area, 2);
  assert.equal(r2.unit, "day");
  assert.equal(r2.date, "2026-12-28"); // Monday after Sat 2026-12-26

  const r3 = parseVoiceBooking("30/12 combine 4 acre", REF);
  assert.equal(r3.machineType, "harvester");
  assert.equal(r3.area, 4);
  assert.equal(r3.unit, "acre");
  assert.equal(r3.date, "2026-12-30");

  const r4 = parseVoiceBooking("2027-01-05 tractor 1 acre", REF);
  assert.equal(r4.machineType, "tractor");
  assert.equal(r4.area, 1);
  assert.equal(r4.unit, "acre");
  assert.equal(r4.date, "2027-01-05");
});

test("empty input returns nulls and marks all fields missing", () => {
  const result = parseVoiceBooking("   ", REF);
  assert.equal(result.machineType, null);
  assert.equal(result.area, null);
  assert.equal(result.unit, null);
  assert.equal(result.date, null);
  assert.equal(result.needsBighaConfirmation, false);
  assert.deepEqual(result.missing, ["machineType", "area", "unit", "date"]);
});

test("partial input reports missing fields without guessing", () => {
  const result = parseVoiceBooking("kal rotavator", REF);
  assert.equal(result.machineType, "tractor");
  assert.equal(result.area, null);
  assert.equal(result.unit, null);
  assert.equal(result.date, "2026-12-27");
  assert.deepEqual(result.missing, ["area", "unit"]);
});
