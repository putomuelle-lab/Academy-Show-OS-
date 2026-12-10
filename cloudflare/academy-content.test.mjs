import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const campusSource = readFileSync(new URL("../campus-data.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const guideLine = app.split("\n")[0];
const prefix = "const lessonGuides = ";
assert.ok(guideLine.startsWith(prefix), "lesson guide catalogue must be the first app declaration");
const guides = JSON.parse(guideLine.slice(prefix.length, -1));
const sandbox = { window: {} };
vm.runInNewContext(campusSource, sandbox);
const data = sandbox.window.SHOWOS_DATA;

test("loads campus data before app runtime", () => {
  assert.ok(index.indexOf("campus-data.js") >= 0);
  assert.ok(index.indexOf("campus-data.js") < index.indexOf("app.js"));
  assert.match(app, /const CAMPUS_DATA = window\.SHOWOS_DATA/);
  assert.match(app, /const premiumCourses =/);
});

test("all seven professional courses are connected to their lesson guides", () => {
  assert.equal(data.courses.length, 7);
  assert.deepEqual(
    [...data.courses].map(course => course.id).sort(),
    Object.keys(guides).sort()
  );
  for (const course of data.courses) {
    assert.equal(course.moduleNames.length, guides[course.id].length, course.id + " module count");
    assert.ok(course.title && course.level && course.prerequisites && course.pitch);
    assert.ok(course.outcomes.length >= 3);
    assert.ok(course.resources.length >= 1);
    for (let i = 0; i < course.moduleNames.length; i++) {
      assert.equal(guides[course.id][i].length, 3, course.id + " lesson count in unit " + i);
    }
  }
});

test("all 102 lesson guides contain the full teaching and assessment structure", () => {
  const required = ["objective", "explain", "steps", "mistakes", "check", "answer", "practice", "evidence", "acceptance", "source"];
  let count = 0;
  for (const [courseId, units] of Object.entries(guides)) {
    for (const [unitIndex, lessons] of units.entries()) {
      for (const [lessonIndex, lesson] of lessons.entries()) {
        count++;
        for (const field of required) {
          assert.ok(lesson[field], courseId + " " + unitIndex + "-" + lessonIndex + " missing " + field);
        }
        assert.ok(Array.isArray(lesson.steps) && lesson.steps.length >= 3);
        assert.ok(Array.isArray(lesson.mistakes) && lesson.mistakes.length >= 2);
        assert.match(lesson.source.url, /^https:\/\//);
      }
    }
  }
  assert.equal(count, 102);
});

test("simulation, operational stages and equipment catalogue are available", () => {
  assert.equal(data.cases.length, 5);
  assert.equal(data.curriculum.length, 5);
  assert.ok(data.devices.length >= 10);
});
