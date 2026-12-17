const canvas = document.querySelector('#paint-canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const toolButtons = document.querySelectorAll('[data-tool]');
const colourButtons = document.querySelectorAll('[data-color]');
const brushSizeInput = document.querySelector('#brush-size');
const sizeValue = document.querySelector('#size-value');
const clearButton = document.querySelector('#clear-canvas');
const saveButton = document.querySelector('#save-image');
const undoButton = document.querySelector('#undo-button');
const redoButton = document.querySelector('#redo-button');

const foregroundColour = document.querySelector('#foreground-colour');
const backgroundColourElement = document.querySelector('#background-colour');
const swapColoursButton = document.querySelector('#swap-colours');

let activeTool = 'pencil';
let currentColour = '#000000';
let backgroundColour = '#ffffff';
let brushSize = 4;
let drawing = false;
let startPoint = null;
let lastPoint = null;
let beforeAction = null;
let zoomed = false;
let undoStack = [];
let redoStack = [];
let selection = null;
let selectionDrag = null;
let selectionPoints = [];
let curveEdit = null;
let curveDragStage = 0;
let overlay = document.createElement('canvas');
overlay.width = canvas.width;
overlay.height = canvas.height;
overlay.className = 'selection-overlay';
canvas.parentElement.appendChild(overlay);
const overlayCtx = overlay.getContext('2d');

const shapeTools = ['line','curve','rectangle','polygon','ellipse','rounded-rectangle'];
const toolsWithDrawing = ['pencil','eraser','brush','airbrush',...shapeTools];

function say(message) { /* Tool explanations are hidden from the interface. */ }
function pointFromEvent(event) {
  const r = canvas.getBoundingClientRect();
  return { x:(event.clientX-r.left)*(canvas.width/r.width), y:(event.clientY-r.top)*(canvas.height/r.height) };
}
function saveHistory() {
  undoStack.push(ctx.getImageData(0,0,canvas.width,canvas.height));
  if (undoStack.length > 30) undoStack.shift();
  redoStack = [];
}
function updateHistoryButtons() {
  if (undoButton) undoButton.disabled = undoStack.length === 0;
  if (redoButton) redoButton.disabled = redoStack.length === 0;
}
function undo() {
  if (selection) commitSelection();
  if (!undoStack.length) return;
  redoStack.push(ctx.getImageData(0,0,canvas.width,canvas.height));
  ctx.putImageData(undoStack.pop(),0,0);
  selection = null; clearSelectionOverlay(); updateHistoryButtons(); say('Undo.');
}
function redo() {
  if (selection) commitSelection();
  if (!redoStack.length) return;
  undoStack.push(ctx.getImageData(0,0,canvas.width,canvas.height));
  ctx.putImageData(redoStack.pop(),0,0);
  selection = null; clearSelectionOverlay(); updateHistoryButtons(); say('Redo.');
}
function colourToRgba(hex) {
  const n = parseInt(hex.slice(1),16);
  return [(n>>16)&255,(n>>8)&255,n&255,255];
}
function drawDot(p) {
  ctx.fillStyle = activeTool === 'eraser' ? backgroundColour : currentColour;
  const radius = (activeTool === 'eraser' ? brushSize*3 : activeTool === 'brush' ? brushSize*2 : brushSize)/2;
  ctx.beginPath(); ctx.arc(p.x,p.y,Math.max(0.5,radius),0,Math.PI*2); ctx.fill();
}
function drawStroke(a,b) {
  ctx.beginPath();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = activeTool === 'eraser' ? brushSize*3 : activeTool === 'brush' ? brushSize*2 : brushSize;
  ctx.strokeStyle = activeTool === 'eraser' ? backgroundColour : currentColour;
  ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
}
function spray(p) {
  const radius = Math.max(8,brushSize*2);
  const dots = Math.max(8,brushSize*3);
  ctx.fillStyle = currentColour;
  for (let i=0;i<dots;i++) {
    const angle = Math.random()*Math.PI*2;
    const distance = Math.random()*radius;
    ctx.fillRect(p.x+Math.cos(angle)*distance,p.y+Math.sin(angle)*distance,1.5,1.5);
  }
}
function drawShape(tool,a,b) {
  const left=Math.min(a.x,b.x), top=Math.min(a.y,b.y), w=Math.abs(b.x-a.x), h=Math.abs(b.y-a.y);
  ctx.strokeStyle=currentColour; ctx.fillStyle=currentColour;
  ctx.lineWidth=brushSize; ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.beginPath();
  if (tool==='line') { ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); }
  if (tool==='curve') { ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); }
  if (tool==='rectangle') ctx.rect(left,top,w,h);
  if (tool==='ellipse') ctx.ellipse(left+w/2,top+h/2,w/2,h/2,0,0,Math.PI*2);
  if (tool==='rounded-rectangle') {
    const r=Math.min(14,w/4,h/4);
    ctx.moveTo(left+r,top); ctx.lineTo(left+w-r,top); ctx.quadraticCurveTo(left+w,top,left+w,top+r);
    ctx.lineTo(left+w,top+h-r); ctx.quadraticCurveTo(left+w,top+h,left+w-r,top+h);
    ctx.lineTo(left+r,top+h); ctx.quadraticCurveTo(left,top+h,left,top+h-r);
    ctx.lineTo(left,top+r); ctx.quadraticCurveTo(left,top,left+r,top);
  }
  if (tool==='polygon') {
    const midX=(a.x+b.x)/2;
    ctx.moveTo(midX,top); ctx.lineTo(left+w,top+h*.38); ctx.lineTo(left+w*.82,top+h);
    ctx.lineTo(left+w*.18,top+h); ctx.lineTo(left,top+h*.38); ctx.closePath();
  }
  ctx.stroke();
}
function drawCurvePreview(edit, control1, control2) {
  ctx.putImageData(edit.before,0,0);
  ctx.strokeStyle=currentColour; ctx.lineWidth=brushSize;
  ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(edit.a.x,edit.a.y);
  ctx.bezierCurveTo(
    control1.x,control1.y,
    control2.x,control2.y,
    edit.b.x,edit.b.y
  );
  ctx.stroke();
}
function finishCurve() {
  if (!curveEdit) return;
  const midpoint={x:(curveEdit.a.x+curveEdit.b.x)/2,y:(curveEdit.a.y+curveEdit.b.y)/2};
  drawCurvePreview(curveEdit,curveEdit.control1||midpoint,curveEdit.control2||midpoint);
  curveEdit=null;
  curveDragStage=0;
  beforeAction=null;
  updateHistoryButtons();
}
function fillAt(p) {
  // While a selection is active, flood-fill its floating image instead
  // of the page underneath it. This keeps the fill inside the selection.
  const fillingSelection = Boolean(selection);
  const targetCanvas = fillingSelection ? selection.canvas : canvas;
  const targetCtx = targetCanvas.getContext('2d');
  const x = Math.floor(fillingSelection ? p.x - selection.x : p.x);
  const y = Math.floor(fillingSelection ? p.y - selection.y : p.y);

  if (x < 0 || y < 0 || x >= targetCanvas.width || y >= targetCanvas.height) return;

  const image = targetCtx.getImageData(0, 0, targetCanvas.width, targetCanvas.height);
  const data = image.data;
  const width = targetCanvas.width;
  const height = targetCanvas.height;
  const start = (y * width + x) * 4;
  const target = [data[start], data[start + 1], data[start + 2], data[start + 3]];
  const replacement = colourToRgba(currentColour);

  // Free-form selections have transparent pixels outside their outline.
  if (fillingSelection && target[3] === 0) return;
  if (target.every((v, i) => v === replacement[i])) return;

  const stack = [[x, y]];
  const seen = new Uint8Array(width * height);
  while (stack.length) {
    const [px, py] = stack.pop();
    if (px < 0 || py < 0 || px >= width || py >= height) continue;

    const pos = py * width + px;
    const idx = pos * 4;
    if (seen[pos]) continue;
    seen[pos] = 1;

    // Alpha-zero pixels form the boundary of a free-form selection.
    if (fillingSelection && data[idx + 3] === 0) continue;

    const tolerance = 90;
    if (
      Math.abs(data[idx] - target[0]) > tolerance ||
      Math.abs(data[idx + 1] - target[1]) > tolerance ||
      Math.abs(data[idx + 2] - target[2]) > tolerance ||
      data[idx + 3] !== target[3]
    ) continue;

    data[idx] = replacement[0];
    data[idx + 1] = replacement[1];
    data[idx + 2] = replacement[2];
    data[idx + 3] = 255;
    stack.push([px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]);
  }

  targetCtx.putImageData(image, 0, 0);
  if (fillingSelection) drawSelectionOutline();
}
function pickAt(p) {
  const pixel=ctx.getImageData(Math.floor(p.x),Math.floor(p.y),1,1).data;
  currentColour='#'+[pixel[0],pixel[1],pixel[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
  foregroundColour.style.background=currentColour;
  colourButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color.toLowerCase()===currentColour)));
  say('Colour picked: '+currentColour+'.');
}
function clearSelectionOverlay() {
  overlayCtx.clearRect(0,0,overlay.width,overlay.height);
}
function drawSelectionOutline() {
  clearSelectionOverlay();
  if (!selection) return;

  // Draw the selected pixels on the separate overlay so they visibly lift
  // off the page and can be moved without painting onto the original canvas.
  overlayCtx.drawImage(selection.canvas, selection.x, selection.y);

  overlayCtx.save();
  overlayCtx.strokeStyle = '#000';
  overlayCtx.lineWidth = 1;
  overlayCtx.setLineDash([4, 3]);
  overlayCtx.beginPath();
  if (selection.points) {
    overlayCtx.moveTo(selection.x + selection.points[0].x, selection.y + selection.points[0].y);
    for (let i = 1; i < selection.points.length; i++) {
      overlayCtx.lineTo(selection.x + selection.points[i].x, selection.y + selection.points[i].y);
    }
    overlayCtx.closePath();
  } else {
    overlayCtx.rect(selection.x, selection.y, selection.w, selection.h);
  }
  overlayCtx.stroke();
  overlayCtx.restore();
}

function pointInsideSelection(p) {
  return selection &&
    p.x >= selection.x && p.x <= selection.x + selection.w &&
    p.y >= selection.y && p.y <= selection.y + selection.h;
}

function makeSelection(points, isFreeform) {
  if (!points || points.length < 2) return;

  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const left = Math.max(0, Math.floor(Math.min(...xs)));
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const right = Math.min(canvas.width, Math.ceil(Math.max(...xs)));
  const bottom = Math.min(canvas.height, Math.ceil(Math.max(...ys)));
  const w = Math.max(1, right - left);
  const h = Math.max(1, bottom - top);

  const cutout = document.createElement('canvas');
  cutout.width = w;
  cutout.height = h;
  const cutCtx = cutout.getContext('2d');

  cutCtx.save();
  cutCtx.beginPath();
  if (isFreeform) {
    cutCtx.moveTo(points[0].x - left, points[0].y - top);
    for (let i = 1; i < points.length; i++) {
      cutCtx.lineTo(points[i].x - left, points[i].y - top);
    }
    cutCtx.closePath();
  } else {
    cutCtx.rect(0, 0, w, h);
  }
  cutCtx.clip();
  cutCtx.drawImage(canvas, left, top, w, h, 0, 0, w, h);
  cutCtx.restore();

  // Remove the selected area from the page, leaving the normal white
  // Paint background behind the floating selection.
  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  if (isFreeform) {
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
  } else {
    ctx.rect(left, top, w, h);
  }
  ctx.fill();
  ctx.restore();

  selection = {
    canvas: cutout,
    x: left,
    y: top,
    w,
    h,
    points: isFreeform ? points.map(p => ({ x: p.x - left, y: p.y - top })) : null
  };
  drawSelectionOutline();
}

function commitSelection() {
  if (selection) {
    ctx.drawImage(selection.canvas, selection.x, selection.y);
  }
  selection = null;
  clearSelectionOverlay();
}

function moveSelectionTo(x, y) {
  if (!selection) return;
  selection.x = Math.max(0, Math.min(canvas.width - selection.w, x));
  selection.y = Math.max(0, Math.min(canvas.height - selection.h, y));
  drawSelectionOutline();
}
function chooseTool(tool) {
  if (curveEdit && tool!=='curve') finishCurve();
  activeTool=tool;
  toolButtons.forEach(b=>{
    const chosen=b.dataset.tool===tool;
    b.classList.toggle('selected',chosen);
    b.setAttribute('aria-pressed',String(chosen));
  });
  canvas.style.cursor=tool==='eraser'?'cell':tool==='magnifier'?'zoom-in':tool==='text'?'text':'crosshair';
  const descriptions={
    'free-select':'Free-form select: drag around the part of the picture you want to select.',
    'select':'Select: drag to draw a rectangular selection.',
    'eraser':'Eraser: drag over the picture to erase.',
    'fill':'Fill with colour: click an enclosed area to fill it.',
    'picker':'Colour picker: click the picture to pick a colour.',
    'magnifier':'Magnifier: click to zoom in or out.',
    'pencil':'Pencil: drag to draw a thin freehand line.',
    'brush':'Brush: drag to paint with a thicker brush.',
    'airbrush':'Airbrush: spray colour by dragging.',
    'text':'Text: click the picture and type your text.',
    'line':'Line: drag to draw a straight line.',
    'curve':'Curve: drag to draw a curved line.',
    'rectangle':'Rectangle: drag to draw a rectangle.',
    'polygon':'Polygon: drag to draw a five-sided polygon.',
    'ellipse':'Ellipse: drag to draw an oval.',
    'rounded-rectangle':'Rounded rectangle: drag to draw a rounded rectangle.'
  };
  say(descriptions[tool]||tool+' selected.');
}
function finishText(p) {
  const text=window.prompt('Enter the text to place on the picture:');
  if(text===null||text==='') return;
  saveHistory(); ctx.fillStyle=currentColour; ctx.font=Math.max(12,brushSize*5)+'px Arial';
  ctx.textBaseline='top'; ctx.fillText(text,p.x,p.y); say('Text added.');
}
function start(event) {
  if(event.button!==0) return;
  event.preventDefault();
  const p=pointFromEvent(event);
  if(activeTool==='magnifier') {
    zoomed=!zoomed;
    canvas.style.width=zoomed?'200%':'100%';
    canvas.style.maxWidth=zoomed?'none':'100%';
    canvas.parentElement.style.width=zoomed?'200%':'100%';
    overlay.style.width=zoomed?'200%':'100%';
    canvas.style.cursor=zoomed?'zoom-out':'zoom-in';
    say(zoomed?'Zoomed in to 200%. Click again to return to 100%.':'Zoom returned to 100%.');
    return;
  }
  if(activeTool==='picker') { pickAt(p); return; }
  if(activeTool==='fill') { saveHistory(); fillAt(p); updateHistoryButtons(); say('Area filled.'); return; }
  if(activeTool==='text') { finishText(p); return; }

  if(activeTool==='select'||activeTool==='free-select') {
    if(selection && pointInsideSelection(p)) {
      selectionDrag={offsetX:p.x-selection.x,offsetY:p.y-selection.y};
      drawing=true;
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    if(selection) commitSelection();
    saveHistory();
    selectionPoints=[p];
    drawing=true;
    canvas.setPointerCapture(event.pointerId);
    return;
  }

  if(activeTool==='curve' && curveEdit) {
    drawing=true;
    curveDragStage=curveEdit.control1 ? 2 : 1;
    canvas.setPointerCapture(event.pointerId);
    return;
  }
  if(!toolsWithDrawing.includes(activeTool)) return;
  if(selection) commitSelection();
  saveHistory();
  beforeAction=ctx.getImageData(0,0,canvas.width,canvas.height);
  drawing=true; startPoint=p; lastPoint=p; canvas.setPointerCapture(event.pointerId);
  if(['pencil','eraser','brush'].includes(activeTool)) drawDot(p);
  if(activeTool==='airbrush') spray(p);
}
function move(event) {
  if(!drawing) return;
  const p=pointFromEvent(event);
  if(activeTool==='select'||activeTool==='free-select') {
    if(selectionDrag && selection) {
      moveSelectionTo(p.x-selectionDrag.offsetX,p.y-selectionDrag.offsetY);
    } else {
      selectionPoints.push(p);
      clearSelectionOverlay();
      overlayCtx.save();
      overlayCtx.setLineDash([4, 3]);
      overlayCtx.strokeStyle = '#000';
      overlayCtx.lineWidth = 1;
      if (activeTool === 'select' && selectionPoints.length > 1) {
        const first = selectionPoints[0];
        const last = selectionPoints[selectionPoints.length - 1];
        overlayCtx.strokeRect(first.x, first.y, last.x - first.x, last.y - first.y);
      } else {
        overlayCtx.beginPath();
        overlayCtx.moveTo(selectionPoints[0].x, selectionPoints[0].y);
        for (let i = 1; i < selectionPoints.length; i++) {
          overlayCtx.lineTo(selectionPoints[i].x, selectionPoints[i].y);
        }
        overlayCtx.stroke();
      }
      overlayCtx.restore();
    }
    return;
  }
  if(activeTool==='curve' && curveEdit) {
    const midpoint={x:(curveEdit.a.x+curveEdit.b.x)/2,y:(curveEdit.a.y+curveEdit.b.y)/2};
    const control1=curveDragStage===1?p:curveEdit.control1;
    const control2=curveDragStage===2?p:midpoint;
    drawCurvePreview(curveEdit,control1,control2);
  } else if(['pencil','eraser','brush'].includes(activeTool)) drawStroke(lastPoint,p);
  else if(activeTool==='airbrush') spray(p);
  else if(shapeTools.includes(activeTool)) {
    ctx.putImageData(beforeAction,0,0);
    drawShape(activeTool,startPoint,p);
  }
  lastPoint=p;
}
function end(event) {
  if(!drawing) return;
  if(activeTool==='select'||activeTool==='free-select') {
    if(selectionDrag) {
      selectionDrag=null;
      say('Selection moved. Drag inside it again to move it, or click outside to finish.');
    } else {
      selectionPoints.push(pointFromEvent(event));
      clearSelectionOverlay();
      makeSelection(selectionPoints,activeTool==='free-select');
      say(activeTool==='free-select'?'Free-form area selected. Drag inside it to move it.':'Area selected. Drag inside it to move it.');
      selectionPoints=[];
    }
  } else if(activeTool==='curve') {
    const p=pointFromEvent(event);
    if (!curveEdit) {
      curveEdit={before:beforeAction,a:startPoint,b:p,control1:null,control2:null};
      ctx.putImageData(curveEdit.before,0,0);
      ctx.strokeStyle=currentColour; ctx.lineWidth=brushSize; ctx.lineCap='round';
      ctx.beginPath(); ctx.moveTo(startPoint.x,startPoint.y); ctx.lineTo(p.x,p.y); ctx.stroke();
    } else if(curveDragStage===1) {
      curveEdit.control1=p;
      const midpoint={x:(curveEdit.a.x+curveEdit.b.x)/2,y:(curveEdit.a.y+curveEdit.b.y)/2};
      drawCurvePreview(curveEdit,p,midpoint);
    } else {
      curveEdit.control2=p;
      drawCurvePreview(curveEdit,curveEdit.control1,p);
      curveEdit=null; curveDragStage=0; beforeAction=null;
      updateHistoryButtons();
    }
  } else if(shapeTools.includes(activeTool)) {
    ctx.putImageData(beforeAction,0,0);
    drawShape(activeTool,startPoint,pointFromEvent(event));
  }
  drawing=false; startPoint=null; lastPoint=null;
  if(activeTool!=='curve' || !curveEdit) beforeAction=null;
  updateHistoryButtons();
}
function clearImage() {
  saveHistory();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  selection = null;
  clearSelectionOverlay();
  updateHistoryButtons();
  say('Image cleared.');
}
function saveImage() {
  if (selection) commitSelection();
  const link=document.createElement('a'); link.download='my-painting.png';
  link.href=canvas.toDataURL('image/png'); link.click(); say('PNG image saved.');
}
function chooseColour(button, asBackground = false) {
  const chosenColour = button.dataset.color;
  if (asBackground) {
    backgroundColour = chosenColour;
    backgroundColourElement.style.background = backgroundColour;
    say(button.getAttribute('aria-label') + ' set as background colour.');
  } else {
    currentColour = chosenColour;
    foregroundColour.style.background = currentColour;
    say(button.getAttribute('aria-label') + ' set as foreground colour.');
  }
  colourButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color.toLowerCase() === currentColour)));
}
function swapColours() {
  const previousForeground = currentColour;
  currentColour = backgroundColour;
  backgroundColour = previousForeground;
  foregroundColour.style.background = currentColour;
  backgroundColourElement.style.background = backgroundColour;
  colourButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.color.toLowerCase() === currentColour)));
  say('Foreground and background colours swapped.');
}

toolButtons.forEach(b=>b.addEventListener('click',()=>chooseTool(b.dataset.tool)));
colourButtons.forEach(b => {
  b.addEventListener('click', () => chooseColour(b, false));
  b.addEventListener('contextmenu', event => {
    event.preventDefault();
    chooseColour(b, true);
  });
});
swapColoursButton?.addEventListener('click', swapColours);
brushSizeInput?.addEventListener('input', () => {
  brushSize = Number(brushSizeInput.value);
  if (sizeValue) {
    sizeValue.value = String(brushSize);
    sizeValue.textContent = String(brushSize);
  }
});
clearButton.addEventListener('click',clearImage);
saveButton.addEventListener('click',saveImage);
undoButton?.addEventListener('click',undo);
redoButton?.addEventListener('click',redo);
canvas.addEventListener('pointerdown',start);
canvas.addEventListener('pointermove',move);
canvas.addEventListener('pointerup',end);
canvas.addEventListener('pointercancel',end);
window.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
  } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    redo();
  } else if (event.key === 'Escape' && selection) {
    commitSelection();
    say('Selection finished.');
  } else if (event.key === 'Delete' && selection) {
    // The selected pixels have already been lifted off the canvas.
    // Deleting them simply discards the floating selection.
    selection = null;
    clearSelectionOverlay();
    updateHistoryButtons();
    say('Selected area deleted.');
  }
});

ctx.fillStyle = '#fff';
ctx.fillRect(0, 0, canvas.width, canvas.height);
updateHistoryButtons();
chooseTool('pencil');
