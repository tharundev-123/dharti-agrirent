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

test("English number words one through twenty", () => {
  const words = [
    ["one", 1],
    ["two", 2],
    ["three", 3],
    ["four", 4],
    ["five", 5],
    ["six", 6],
    ["seven", 7],
    ["eight", 8],
    ["nine", 9],
    ["ten", 10],
    ["eleven", 11],
    ["twelve", 12],
    ["thirteen", 13],
    ["fourteen", 14],
    ["fifteen", 15],
    ["sixteen", 16],
    ["seventeen", 17],
    ["eighteen", 18],
    ["nineteen", 19],
    ["twenty", 20],
  ];
  for (const [word, expected] of words) {
    const result = parseVoiceBooking(`Need a tractor for ${word} acres tomorrow`, REF);
    assert.equal(result.machineType, "tractor", `machine failed for ${word}`);
    assert.equal(result.area, expected, `area failed for ${word}`);
    assert.equal(result.unit, "acre", `unit failed for ${word}`);
    assert.equal(result.date, "2026-12-27", `date failed for ${word}`);
  }
});

test("English half and compound half expressions", () => {
  const r1 = parseVoiceBooking("I need a rotavator for half an acre today", REF);
  assert.equal(r1.machineType, "tractor");
  assert.equal(r1.area, 0.5);
  assert.equal(r1.unit, "acre");
  assert.equal(r1.date, "2026-12-26");

  const r2 = parseVoiceBooking("Book a sprayer for half a day tomorrow", REF);
  assert.equal(r2.machineType, "small_tool");
  assert.equal(r2.area, 0.5);
  assert.equal(r2.unit, "day");
  assert.equal(r2.date, "2026-12-27");

  const r3 = parseVoiceBooking("Need straw reaper for two and a half hours day after tomorrow", REF);
  assert.equal(r3.machineType, "straw_reaper");
  assert.equal(r3.area, 2.5);
  assert.equal(r3.unit, "hour");
  assert.equal(r3.date, "2026-12-28");

  const r4 = parseVoiceBooking("harvester for a half acre today", REF);
  assert.equal(r4.machineType, "harvester");
  assert.equal(r4.area, 0.5);
  assert.equal(r4.unit, "acre");
  assert.equal(r4.date, "2026-12-26");
});

test("English bookable machine types and relative dates", () => {
  const cases = [
    ["Need a rotavator for three acres today", "tractor", 3, "acre", "2026-12-26"],
    ["Need a tractor for four hours tomorrow", "tractor", 4, "hour", "2026-12-27"],
    ["Book seed drill for twelve acres day after tomorrow", "seed_drill", 12, "acre", "2026-12-28"],
    ["Harvester needed for eight acres on Tuesday", "harvester", 8, "acre", "2026-12-29"],
    ["Straw reaper for three hours on Wednesday", "straw_reaper", 3, "hour", "2026-12-30"],
    ["Book a sprayer for two days on Thursday", "small_tool", 2, "day", "2026-12-31"],
    ["Need a water pump for one day on Friday", "small_tool", 1, "day", "2027-01-01"],
  ];
  for (const [text, machineType, area, unit, date] of cases) {
    const res = parseVoiceBooking(text, REF);
    assert.equal(res.machineType, machineType, `machine failed for: ${text}`);
    assert.equal(res.area, area, `area failed for: ${text}`);
    assert.equal(res.unit, unit, `unit failed for: ${text}`);
    assert.equal(res.date, date, `date failed for: ${text}`);
    assert.equal(res.needsBighaConfirmation, false);
  }
});

test("English weekdays resolve to next occurrence from Saturday 2026-12-26", () => {
  const weekdays = [
    ["sunday", "2026-12-27"],
    ["monday", "2026-12-28"],
    ["tuesday", "2026-12-29"],
    ["wednesday", "2026-12-30"],
    ["thursday", "2026-12-31"],
    ["friday", "2027-01-01"],
    ["saturday", "2027-01-02"],
  ];
  for (const [day, expectedDate] of weekdays) {
    const res = parseVoiceBooking(`tractor 2 acres ${day}`, REF);
    assert.equal(res.date, expectedDate, `weekday failed for ${day}`);
  }
});

test("English bigha stays flagged for staff without conversion", () => {
  const res = parseVoiceBooking("Need seed drill for fifteen bigha tomorrow", REF);
  assert.equal(res.machineType, "seed_drill");
  assert.equal(res.area, 15);
  assert.equal(res.unit, "bigha");
  assert.equal(res.date, "2026-12-27");
  assert.equal(res.needsBighaConfirmation, true);
});
