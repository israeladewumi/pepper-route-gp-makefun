// PEPPER ROUTE GP entry point: screens (race / catalog / medal
// wall), season state, game loop, staged screenshot states.
import { CIRCUITS } from './circuits.js';
import { MODES } from './config.js';
import { RACERS } from './racers.js';
import { championshipAfterRace, createRace, stepRace } from './engine.js';
import { cameraFor, drawTrack } from './render-track.js';
import { drawKarts } from './render-karts.js';
import { drawBottomStrip, drawCountdown, drawEventLog, drawRaceHud, drawTopBanner } from './render-hud.js';
import { drawCatalog } from './render-catalog.js';
import { drawMedalWall } from './render-medals.js';
import { input, installInput, installMouse } from './input.js';
import { engineSound, ensureAudio, finishSound } from './audio.js';
import { stagedShot } from './shots.js';
import { runSelftest } from './selftest.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

const season = {
  screen: 'race',
  circuitIndex: 0,
  modeIndex: 0,
  racerIndex: 0,
  earnedMedals: new Set(),
  championship: {},
  championshipWins: {},
  racesDone: 0,
  seasonScore: 0,
  seasonLine: 'Season opener: drift the pepper line, bank the multiplier.',
  race: null,
  scoredRace: null,
};

function playerRacerId() {
  return RACERS[season.racerIndex].id;
}

function startRace() {
  season.race = createRace(
    CIRCUITS[season.circuitIndex % CIRCUITS.length],
    MODES[season.modeIndex % MODES.length],
    playerRacerId(),
    1000 + season.racesDone * 131 + season.circuitIndex,
  );
  season.screen = 'race';
}

function bankFinishedRace() {
  const race = season.race;
  if (!race || race.state !== 'finished' || season.scoredRace === race) return;
  season.scoredRace = race;
  for (const id of race.earnedMedals) season.earnedMedals.add(id);
  const points = championshipAfterRace(race.standings);
  for (const [id, pts] of Object.entries(points)) {
    season.championship[id] = (season.championship[id] || 0) + pts;
  }
  const winner = race.standings[0];
  season.championshipWins[winner.racer.id] = (season.championshipWins[winner.racer.id] || 0) + 1;
  season.racesDone++;
  season.seasonScore += race.score;
  season.seasonLine = 'Last race: P' + race.player.position + ' on ' + race.circuit.name +
    ' · +' + race.score.toLocaleString('en-US') + ' · ' + race.earnedMedals.length + ' medals';
  finishSound();
}

function nextRace() {
  bankFinishedRace();
  season.circuitIndex = (season.circuitIndex + 1) % CIRCUITS.length;
  startRace();
}

function onAction(key) {
  ensureAudio();
  if (key === 'enter') {
    if (season.screen !== 'race' || (season.race && season.race.state === 'finished')) nextRace();
  } else if (key === 'c') {
    season.screen = season.screen === 'catalog' ? 'race' : 'catalog';
  } else if (key === 'm') {
    season.screen = season.screen === 'medals' ? 'race' : 'medals';
  } else if (key === 'tab') {
    season.racerIndex = (season.racerIndex + 1) % RACERS.length;
    if (season.screen === 'race' && season.race && season.race.state === 'countdown') startRace();
  } else if (key === 'g') {
    season.modeIndex = (season.modeIndex + 1) % MODES.length;
    startRace();
  } else if (/^[1-9]$/.test(key)) {
    season.circuitIndex = Number(key) - 1;
    startRace();
  } else if (key === '0') {
    season.circuitIndex = 9;
    startRace();
  } else if (key === '-') {
    season.circuitIndex = 10;
    startRace();
  } else if (key === '=') {
    season.circuitIndex = 11;
    startRace();
  } else if (key === 'r') {
    startRace();
  }
}

function drawRace(race, earnedCount) {
  ctx.fillStyle = '#f7e3ba';
  ctx.fillRect(0, 0, 1280, 720);
  drawTopBanner(ctx, race);
  const camera = cameraFor(race);
  drawTrack(ctx, race, camera);
  drawKarts(ctx, race, camera);
  drawEventLog(ctx, race);
  drawCountdown(ctx, race);
  drawRaceHud(ctx, race, earnedCount);
  drawBottomStrip(ctx, race);
}

function drawSeason() {
  if (season.screen === 'catalog') {
    drawCatalog(ctx, CIRCUITS[season.circuitIndex].id, playerRacerId());
  } else if (season.screen === 'medals') {
    drawMedalWall(ctx, {
      earnedMedals: season.earnedMedals,
      championship: season.championship,
      championshipWins: season.championshipWins,
      playerRacerId: playerRacerId(),
      nextCircuitIndex: season.circuitIndex,
      racesDone: season.racesDone,
      seasonScore: season.seasonScore,
      seasonLine: season.seasonLine,
    });
  } else {
    drawRace(season.race, season.earnedMedals.size);
  }
}

// Staged screenshot states (?shot=1..4): one deterministic frame.
const staged = params.has('shot') ? stagedShot(params.get('shot')) : null;
if (staged || params.has('selftest')) document.body.classList.add('shot');
if (staged) {
  if (staged.screen === 'race') drawRace(staged.race, staged.earnedCount);
  else if (staged.screen === 'catalog') drawCatalog(ctx, staged.selectedCircuit, staged.selectedRacer);
  else drawMedalWall(ctx, staged);
  document.title = document.title + ' [shot ' + params.get('shot') + ' staged]';
} else if (params.has('selftest')) {
  const report = runSelftest();
  ctx.fillStyle = '#fff6e5';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = report.ok ? '#2e7d32' : '#c1272d';
  ctx.font = '800 40px Verdana, sans-serif';
  ctx.fillText('SELFTEST ' + report.passed + '/' + report.total + (report.ok ? ' OK' : ' FAIL'), 60, 90);
  ctx.font = '600 19px Verdana, sans-serif';
  ctx.fillStyle = '#2b1a12';
  report.results.filter(r => !r.pass).slice(0, 20).forEach((r, i) => {
    ctx.fillText('FAIL: ' + r.name, 60, 140 + i * 28);
  });
  const el = document.getElementById('selftest');
  if (el) el.textContent = 'SELFTEST ' + report.passed + '/' + report.total + (report.ok ? ' OK' : ' FAIL');
} else {
  installInput(key => { if (key !== 'tab') onAction(key); else { onAction(key); } });
  installMouse(canvas, onAction);
  window.addEventListener('keydown', event => {
    if (event.key === 'Tab') event.preventDefault();
  });
  startRace();
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (season.screen === 'race' && season.race) {
      accumulator += elapsed;
      const step = 1 / 60;
      while (accumulator >= step) {
        stepRace(season.race, input, step);
        accumulator -= step;
      }
      bankFinishedRace();
      const p = season.race.player;
      engineSound(Math.abs(p.speed) / 380, p.drifting, p.boost > 0);
    }
    drawSeason();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
