// Starlight Survey — the renderer: one canvas, one fixed 1280x720 logical
// field scaled to the window. It paints the map, the ship, the HUD, the
// discovery log and the title / pause / end screens.

import { FIELD, FONT, FUEL, PALETTE, SCAN } from './config.js';
import { formatClock, recentLogLines, summaryLines } from './log.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const HUD_HEIGHT = 46;
const LOG_WIDTH = 300;

function fuelColor(fuel) {
  if (fuel <= FUEL.lowWarning) return PALETTE.fuelEmpty;
  if (fuel <= FUEL.lowWarning * 2) return PALETTE.fuelLow;
  return PALETTE.fuelOk;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const width = canvas.clientWidth || FIELD.width;
    const height = canvas.clientHeight || FIELD.height;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    return scale;
  }

  function drawBackground(world, elapsed) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of world.nebulae) {
      ctx.fillStyle = PALETTE[nebula.color];
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(nebula.x, nebula.y, nebula.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const star of world.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * 1.4 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.tint;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(planet, elapsed) {
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(232, 183, 58, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y, planet.radius * 1.7, planet.radius * 0.45, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = planet.color;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = planet.dark;
    for (const crater of planet.craters) {
      ctx.beginPath();
      ctx.arc(
        planet.x + crater.x * planet.radius,
        planet.y + crater.y * planet.radius,
        crater.r * planet.radius, 0, Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    ctx.stroke();
    const label = planet.scanned ? `✓ ${planet.name}` : planet.name;
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = planet.scanned ? '#8ff0b3' : PALETTE.text;
    ctx.fillText(label, planet.x, planet.y - planet.radius - 10);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(planet.scanned ? planet.resource : planet.kind, planet.x, planet.y + planet.radius + 17);
  }

  function drawStation(station, elapsed) {
    const blink = 0.5 + 0.5 * Math.sin(elapsed * 3);
    ctx.strokeStyle = PALETTE.station;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(station.x, station.y, station.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3a2f10';
    ctx.beginPath();
    ctx.arc(station.x, station.y, station.radius - 4, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const angle = (i * Math.PI) / 2 + elapsed * 0.15;
      ctx.beginPath();
      ctx.moveTo(station.x + Math.cos(angle) * station.radius, station.y + Math.sin(angle) * station.radius);
      ctx.lineTo(station.x + Math.cos(angle) * (station.radius + 14), station.y + Math.sin(angle) * (station.radius + 14));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(255, 209, 102, ${0.4 + 0.6 * blink})`;
    ctx.beginPath();
    ctx.arc(station.x, station.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.station;
    ctx.fillText('MERIDIAN STATION', station.x, station.y - station.radius - 24);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('dock here to refuel', station.x, station.y + station.radius + 30);
  }

  function drawShip(ship) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-24 - Math.random() * 6, 0);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(5, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScanRange(game) {
    const scan = game.scan;
    if (!scan) return;
    const planet = scan.planet;
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + SCAN.rangeExtra, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const fraction = scan.progress / SCAN.seconds;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(planet.x - 70, planet.y - planet.radius - 34, 140, 20);
    ctx.strokeStyle = PALETTE.scanRing;
    ctx.strokeRect(planet.x - 70, planet.y - planet.radius - 34, 140, 20);
    ctx.fillStyle = PALETTE.scanRing;
    ctx.fillRect(planet.x - 68, planet.y - planet.radius - 32, 136 * fraction, 16);
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`SCANNING ${planet.name.toUpperCase()}… ${Math.round(fraction * 100)}%`, planet.x, planet.y - planet.radius - 38);
  }

  function drawWaypoint(game) {
    if (!game.target || game.screen !== SCREEN_PLAY) return;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(game.target.x, game.target.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(game.target.x - 16, game.target.y);
    ctx.lineTo(game.target.x + 16, game.target.y);
    ctx.moveTo(game.target.x, game.target.y - 16);
    ctx.lineTo(game.target.x, game.target.y + 16);
    ctx.stroke();
  }

  function drawHud(game) {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('STARLIGHT SURVEY', 16, 29);
    // Fuel gauge.
    const barX = 230;
    const barW = 220;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('FUEL', barX, 29);
    ctx.fillStyle = '#1c2942';
    ctx.fillRect(barX + 44, 16, barW, 16);
    ctx.fillStyle = fuelColor(game.fuel);
    ctx.fillRect(barX + 44, 16, barW * (game.fuel / FUEL.max), 16);
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.strokeRect(barX + 44, 16, barW, 16);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${Math.round(game.fuel)}`, barX + 44 + barW + 10, 29);
    // Credits, clock, surveyed count.
    let x = 590;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(`◈ ${game.credits} cr`, x, 29);
    x = 730;
    ctx.fillStyle = game.timeLeft <= 30 ? PALETTE.fuelEmpty : PALETTE.text;
    ctx.fillText(`⏱ ${formatClock(game.timeLeft)}`, x, 29);
    x = 880;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Surveyed ${game.scannedCount}/6`, x, 29);
    if (game.fuel <= FUEL.lowWarning && game.screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.fuelEmpty;
      ctx.font = `700 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('LOW FUEL — return to Meridian Station', FIELD.width / 2, HUD_HEIGHT + 22);
    }
  }

  function drawLogPanel(game) {
    const x = FIELD.width - LOG_WIDTH - 12;
    const y = HUD_HEIGHT + 12;
    const height = 210;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, LOG_WIDTH, height);
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.strokeRect(x, y, LOG_WIDTH, height);
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('DISCOVERY LOG', x + 12, y + 22);
    ctx.font = `12px ${FONT}`;
    const lines = recentLogLines(game, 8);
    if (lines.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('No discoveries yet.', x + 12, y + 48);
      ctx.fillText('Fly to a planet and scan it.', x + 12, y + 66);
    } else {
      lines.forEach((line, i) => {
        ctx.fillStyle = PALETTE.logText;
        ctx.fillText(line.slice(0, 46), x + 12, y + 48 + i * 19);
      });
    }
  }

  function drawFlash(game) {
    if (!game.flash) return;
    ctx.globalAlpha = Math.min(1, game.flash.timer);
    ctx.fillStyle = PALETTE.panel;
    const width = 560;
    ctx.fillRect((FIELD.width - width) / 2, 92, width, 46);
    ctx.strokeStyle = PALETTE.accent;
    ctx.strokeRect((FIELD.width - width) / 2, 92, width, 46);
    ctx.font = `700 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(game.flash.text, FIELD.width / 2, 121);
    ctx.globalAlpha = 1;
  }

  function drawHint(game) {
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    const near = game.nearPlanet;
    const hint = near && !near.scanned
      ? `In range of ${near.name} — press SPACE or click it to scan`
      : 'WASD / arrows to thrust · click a planet to fly there · SPACE to scan · P to pause';
    ctx.fillText(hint, FIELD.width / 2, FIELD.height - 14);
  }

  function drawPanel(title, lines, footnote) {
    const width = 620;
    const height = 92 + lines.length * 26 + (footnote ? 34 : 0);
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.textAlign = 'center';
    ctx.font = `700 34px ${FONT}`;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(title, FIELD.width / 2, y + 56);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    lines.forEach((line, i) => {
      ctx.fillText(line, FIELD.width / 2, y + 96 + i * 26);
    });
    if (footnote) {
      ctx.font = `700 15px ${FONT}`;
      ctx.fillStyle = PALETTE.accent;
      ctx.fillText(footnote, FIELD.width / 2, y + height - 22);
    }
  }

  function drawTitle(game, best) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel('STARLIGHT SURVEY', [
      'A solo survey pilot, one ship, six uncharted worlds.',
      '',
      'GOAL — Survey all six planets before the 3:30 survey window ends.',
      'Thrust burns fuel. Refuel ONLY at Meridian Station, so plan your route.',
      'Farther worlds pay more credits: Ostryn is worth 180 cr, Pyralis only 40.',
      '',
      'WASD / arrow keys — thrust (drift is real: brake early)',
      'Mouse click — fly to a planet, or scan it when you are in range',
      'SPACE — scan a planet in range · P — pause',
      '',
      best > 0 ? `Best survey so far: ${best} credits` : 'Your first survey awaits, pilot.',
    ], 'Press SPACE or click to launch');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel('PAUSED', ['The survey window waits for no one — but it waits for you.'], 'Press P or SPACE to resume');
  }

  function drawOver(game) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const won = game.result && game.result.won;
    const title = won ? 'MISSION COMPLETE' : 'MISSION FAILED';
    const reason = game.result ? game.result.reason : '';
    const lines = [
      reason,
      '',
      `Credits earned: ${game.credits}   ·   Worlds surveyed: ${game.scannedCount} of 6`,
      `Time used: ${formatClock(game.elapsed)}   ·   Time left: ${formatClock(game.timeLeft)}`,
      '',
      ...summaryLines(game),
    ];
    if (summaryLines(game).length === 0) lines.push('No worlds surveyed — the log stays empty.');
    drawPanel(title, lines, 'Press SPACE or click to survey again');
  }

  function draw(game, best) {
    const scale = fitCanvas();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackground(game.world, game.elapsed);
    for (const planet of game.world.planets) drawPlanet(planet, game.elapsed);
    drawStation(game.world.station, game.elapsed);
    drawWaypoint(game);
    drawShip(game.ship);
    drawScanRange(game);
    drawHud(game);
    if (game.screen === SCREEN_PLAY || game.screen === SCREEN_PAUSED) drawLogPanel(game);
    drawFlash(game);
    if (game.screen === SCREEN_PLAY) drawHint(game);
    if (game.screen === SCREEN_TITLE) drawTitle(game, best);
    else if (game.screen === SCREEN_PAUSED) drawPaused();
    else if (game.screen === SCREEN_OVER) drawOver(game);
  }

  return { draw };
}
