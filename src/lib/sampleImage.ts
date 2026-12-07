import type { WorkspaceImage } from "../types";

/** A built-in landscape so the workflow can be tried without a file on disk. */
export function createSampleImage(): WorkspaceImage {
  const width = 1200;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not draw the sample image in this browser.");
  }

  const sky = ctx.createLinearGradient(0, 0, 0, 480);
  sky.addColorStop(0, "#7eb7dc");
  sky.addColorStop(0.55, "#d5ebf6");
  sky.addColorStop(1, "#f3f0d8");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#f6d365";
  ctx.beginPath();
  ctx.arc(980, 140, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.9)";
  drawCloud(ctx, 160, 150);
  drawCloud(ctx, 390, 110);

  ctx.fillStyle = "#8aaf62";
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.quadraticCurveTo(280, 390, 640, 490);
  ctx.quadraticCurveTo(920, 570, 1200, 450);
  ctx.lineTo(1200, 800);
  ctx.lineTo(0, 800);
  ctx.fill();

  ctx.fillStyle = "#6f9450";
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.quadraticCurveTo(420, 520, 1200, 650);
  ctx.lineTo(1200, 800);
  ctx.lineTo(0, 800);
  ctx.fill();

  ctx.fillStyle = "#e2d0ad";
  ctx.beginPath();
  ctx.moveTo(540, 800);
  ctx.lineTo(690, 800);
  ctx.lineTo(650, 545);
  ctx.lineTo(585, 545);
  ctx.fill();

  ctx.fillStyle = "#f4f0e6";
  ctx.fillRect(760, 430, 230, 175);
  ctx.fillStyle = "#c4491d";
  ctx.beginPath();
  ctx.moveTo(735, 432);
  ctx.lineTo(875, 325);
  ctx.lineTo(1015, 432);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#6d4c38";
  ctx.fillRect(846, 515, 52, 90);
  ctx.fillStyle = "#9fd0ea";
  ctx.fillRect(792, 468, 50, 42);
  ctx.fillRect(908, 468, 50, 42);
  ctx.strokeStyle = "#f4f0e6";
  ctx.lineWidth = 4;
  ctx.strokeRect(792, 468, 50, 42);
  ctx.strokeRect(908, 468, 50, 42);

  ctx.fillStyle = "#6b442c";
  ctx.fillRect(248, 500, 26, 120);
  ctx.fillStyle = "#2f6b45";
  ctx.beginPath();
  ctx.arc(261, 470, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#38784d";
  ctx.beginPath();
  ctx.arc(230, 500, 46, 0, Math.PI * 2);
  ctx.arc(300, 505, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#6d4c38";
  ctx.fillRect(430, 575, 130, 12);
  ctx.fillRect(446, 587, 10, 32);
  ctx.fillRect(534, 587, 10, 32);
  ctx.fillRect(442, 548, 108, 10);

  return {
    url: canvas.toDataURL("image/png"),
    name: "sample-landscape.png",
    width,
    height,
    source: "sample",
  };
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.arc(x + 34, y - 12, 38, 0, Math.PI * 2);
  ctx.arc(x + 72, y, 28, 0, Math.PI * 2);
  ctx.fill();
}
