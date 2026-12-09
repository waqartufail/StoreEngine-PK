import test from "node:test";import assert from "node:assert/strict";import {runDisasterRecoveryDrill} from "./disasterRecoveryDrill.mjs";
test("F02 automated isolated disaster recovery drill verifies archive, restoration, integrity and rollback",async()=>{const r=await runDisasterRecoveryDrill();assert.equal(r.status,"Passed");assert.equal(r.steps.length,5);assert.equal(r.liveTrafficChanged,false);});
test("F02 authenticated drill rejects corrupt encrypted archive before SQL import",async()=>{await assert.rejects(()=>runDisasterRecoveryDrill({tamper:true}));});
