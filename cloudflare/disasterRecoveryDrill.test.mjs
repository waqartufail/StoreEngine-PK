import test from "node:test";import assert from "node:assert/strict";import {runDisasterRecoveryDrill} from "./disasterRecoveryDrill.mjs";
test("F02 automated isolated disaster recovery drill verifies archive, restoration, integrity and rollback",async()=>{const r=await runDisasterRecoveryDrill();assert.equal(r.status,"Passed");assert.equal(r.steps.length,5);assert.equal(r.liveTrafficChanged,false);});
test("F02 authenticated drill rejects corrupt encrypted archive before SQL import",async()=>{await assert.rejects(()=>runDisasterRecoveryDrill({tamper:true}));});

import {rehearseAuthenticatedSql} from "./sqlRecoveryRehearsal.mjs";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";import {join} from "node:path";
test("F02 archive rehearsal reconstructs legacy and partitioned workspace, rejects incomplete data",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"buildzy-rehearsal-test-")),p=join(dir,"input.sql");
 const q=x=>"'"+JSON.stringify(x).replaceAll("'","''")+"'",data={executive:{email:"owner@example.test"},stores:[{id:1,slug:"store",email:"merchant@example.test",products:[],orders:[]}],nextStore:2,nextProduct:1,nextOrder:1};
 const meta="CREATE TABLE workspace_meta(id INTEGER PRIMARY KEY,revision INTEGER,chunk_count INTEGER);INSERT INTO workspace_meta VALUES(1,5,1);";
 try{
  await writeFile(p,meta+"CREATE TABLE workspace_chunks(chunk_no INTEGER,content TEXT);INSERT INTO workspace_chunks VALUES(0,"+q(data)+");");
  assert.equal((await rehearseAuthenticatedSql(p,join(dir,"legacy.sqlite"))).stores,1);
  const {stores,...global}=data;
  await writeFile(p,meta+"CREATE TABLE partition_mode(id INTEGER,generation TEXT);INSERT INTO partition_mode VALUES(1,'g');CREATE TABLE partition_directory(generation TEXT,store_id INTEGER);INSERT INTO partition_directory VALUES('g',1);CREATE TABLE partition_chunks(generation TEXT,scope TEXT,chunk_no INTEGER,content TEXT);INSERT INTO partition_chunks VALUES('g','global',0,"+q(global)+"),('g','store:1',0,"+q(stores[0])+");");
  assert.equal((await rehearseAuthenticatedSql(p,join(dir,"partition.sqlite"))).partitioned,true);
  await writeFile(p,meta+"CREATE TABLE workspace_chunks(chunk_no INTEGER,content TEXT);");
  await assert.rejects(()=>rehearseAuthenticatedSql(p,join(dir,"invalid.sqlite")));
  await writeFile(p,"ATTACH DATABASE ':memory:' AS unsafe;");
  await assert.rejects(()=>rehearseAuthenticatedSql(p,join(dir,"attach.sqlite")),/could not be imported/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
