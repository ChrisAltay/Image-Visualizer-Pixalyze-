// --- DOM
const fileInput = document.getElementById('fileInput');
const chkR = document.getElementById('chkR');
const chkG = document.getElementById('chkG');
const chkB = document.getElementById('chkB');
const btnSave = document.getElementById('btnSave');

const imgCanvas = document.getElementById('imgCanvas');
const ctx = imgCanvas.getContext('2d', { willReadFrequently:true });

const histCanvas = document.getElementById('histCanvas');
const barCanvas  = document.getElementById('barCanvas');

const cursorInfo = document.getElementById('cursorInfo');
const selInfo    = document.getElementById('selInfo');

let img = new Image();
let fileName = '';
let rect = null; // {x,y,w,h}
let dragging = false;

// --- Chart.js instances (dark)
let histChart, barChart;
Chart.defaults.color = '#cbd5e1';
Chart.defaults.borderColor = 'rgba(148,163,184,.25)';
Chart.defaults.plugins.legend.labels.boxWidth = 14;

function makeCharts(){
  if(histChart) histChart.destroy();
  if(barChart)  barChart.destroy();

  histChart = new Chart(histCanvas, {
    type:'bar',
    data:{
      labels: Array.from({length:256}, (_,i)=>i),
      datasets:[
        {label:'Red',   data:new Array(256).fill(0), hidden:!chkR.checked, borderWidth:0,
          backgroundColor:'rgba(239,68,68,.5)'},
        {label:'Green', data:new Array(256).fill(0), hidden:!chkG.checked, borderWidth:0,
          backgroundColor:'rgba(34,197,94,.5)'},
        {label:'Blue',  data:new Array(256).fill(0), hidden:!chkB.checked, borderWidth:0,
          backgroundColor:'rgba(96,165,250,.5)'}
      ]
    },
    options:{
      maintainAspectRatio:false,
      scales:{
        x:{ticks:{maxTicksLimit:10}},
        y:{beginAtZero:true}
      }
    }
  });

  barChart = new Chart(barCanvas, {
    type:'bar',
    data:{
      labels:['R','G','B','T'],
      datasets:[{
        label:'Average value (0–255)',
        data:[0,0,0,0],
        backgroundColor:[
          'rgba(239,68,68,.7)',
          'rgba(34,197,94,.7)',
          'rgba(96,165,250,.7)',
          'rgba(203,213,225,.7)' // transparency (alpha)
        ],
        borderWidth:0,
        borderRadius:10
      }]
    },
    options:{
      maintainAspectRatio:false,
      scales:{
        y:{beginAtZero:true, max:255}
      }
    }
  });
}
makeCharts();

// --- Helpers
function fitCanvasToStage(){
  // Fit image canvas to its container (with some max to keep triangle layout)
  const box = imgCanvas.parentElement.getBoundingClientRect();
  imgCanvas.width  = Math.min(box.width  - 18, 1100);
  imgCanvas.height = Math.min(box.height - 18, 520);
  if(img.complete && img.naturalWidth) drawImage();
}
window.addEventListener('resize', fitCanvasToStage);

function drawImage(){
  // clear
  ctx.clearRect(0,0,imgCanvas.width,imgCanvas.height);
  // cover-fit image
  const iw = img.naturalWidth, ih = img.naturalHeight;
  const cw = imgCanvas.width,  ch = imgCanvas.height;
  const ir = iw/ih, cr = cw/ch;
  let w,h,x,y;
  if(ir > cr){ 
    h = ch; w = h*ir; x = (cw - w)/2; y = 0;
  }else{
    w = cw; h = w/ir; x = 0; y = (ch - h)/2;
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, x,y,w,h);
  
  if(rect){
    ctx.save();
    ctx.strokeStyle = '#7dd3fc';
    ctx.setLineDash([8,6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }
}

function computeStats(r){
  const {x,y,w,h} = r;
  if(w<=0 || h<=0) return null;
  const data = ctx.getImageData(x,y,w,h).data;
  const rHist = new Array(256).fill(0);
  const gHist = new Array(256).fill(0);
  const bHist = new Array(256).fill(0);
  let sumR=0,sumG=0,sumB=0,sumA=0,count=0;
  for(let i=0;i<data.length;i+=4){
    const R=data[i], G=data[i+1], B=data[i+2], A=data[i+3];
    rHist[R]++; gHist[G]++; bHist[B]++;
    sumR+=R; sumG+=G; sumB+=B; sumA+=A; count++;
  }
  const avg = {
    R: count? sumR/count : 0,
    G: count? sumG/count : 0,
    B: count? sumB/count : 0,
    T: count? sumA/count : 255
  };
  return { rHist, gHist, bHist, avg, count };
}

function refreshCharts(stats){
  if(!stats){ return; }
  const {rHist, gHist, bHist, avg} = stats;

  // histogram
  histChart.data.datasets[0].data = rHist;
  histChart.data.datasets[1].data = gHist;
  histChart.data.datasets[2].data = bHist;
  histChart.data.datasets[0].hidden = !chkR.checked;
  histChart.data.datasets[1].hidden = !chkG.checked;
  histChart.data.datasets[2].hidden = !chkB.checked;
  histChart.update('none');

  // bar (averages)
  const showR = chkR.checked ? avg.R : 0;
  const showG = chkG.checked ? avg.G : 0;
  const showB = chkB.checked ? avg.B : 0;
  barChart.data.datasets[0].data = [showR, showG, showB, avg.T];
  barChart.update('none');
}

// --- Mouse / draw selection
imgCanvas.addEventListener('mousemove', e=>{
  if(!img.naturalWidth) return;
  const rectEl = imgCanvas.getBoundingClientRect();
  const x = Math.floor(e.clientX - rectEl.left);
  const y = Math.floor(e.clientY - rectEl.top);
  const pix = ctx.getImageData(x,y,1,1).data;
  cursorInfo.textContent = `x: ${x}, y: ${y}  |  R: ${pix[0]}, G: ${pix[1]}, B: ${pix[2]}, T: ${pix[3]}`;

  if(dragging && rect){
    rect.w = x - rect.x0;
    rect.h = y - rect.y0;
    // normalize for drawing & stats
    rect.x = Math.min(rect.x0, rect.x0 + rect.w);
    rect.y = Math.min(rect.y0, rect.y0 + rect.h);
    rect.w = Math.abs(rect.w);
    rect.h = Math.abs(rect.h);
    drawImage();
  }
});

imgCanvas.addEventListener('mousedown', e=>{
  if(!img.naturalWidth) return;
  const b = imgCanvas.getBoundingClientRect();
  const x = Math.floor(e.clientX - b.left);
  const y = Math.floor(e.clientY - b.top);
  rect = { x0:x, y0:y, x, y, w:0, h:0 };
  dragging = true;
});

window.addEventListener('mouseup', ()=>{
  if(!dragging) return;
  dragging = false;
  drawImage();
  const stats = computeStats(rect);
  if(stats){
    selInfo.textContent = `Rect (${rect.x},${rect.y}) • ${rect.w}×${rect.h}  |  Avg R ${stats.avg.R.toFixed(1)}  G ${stats.avg.G.toFixed(1)}  B ${stats.avg.B.toFixed(1)}  T ${stats.avg.T.toFixed(1)}`;
    refreshCharts(stats);
    btnSave.disabled = false;
  }else{
    selInfo.textContent = 'Selection cleared. Drag to draw again.';
    btnSave.disabled = true;
  }
});

// --- Checkboxes update charts instantly
[chkR,chkG,chkB].forEach(cb=>cb.addEventListener('change', ()=>{
  if(rect){
    const stats = computeStats(rect);
    refreshCharts(stats);
  }
}));

// --- File upload
fileInput.addEventListener('change', e=>{
  const f = e.target.files[0];
  if(!f) return;
  fileName = f.name;
  img.onload = ()=>{
    fitCanvasToStage();
    rect = null; btnSave.disabled = true;
    selInfo.textContent = 'Draw a rectangle to analyze.';
  };
  img.src = URL.createObjectURL(f);
});

document.getElementById('btnSave').addEventListener('click', async ()=>{
  if(!rect){ return; }
  const stats = computeStats(rect);
  if(!stats) return;

  const payload = new URLSearchParams({
    file_name: fileName || 'uploaded',
    x: rect.x, y: rect.y,
    R: stats.avg.R.toFixed(2),
    G: stats.avg.G.toFixed(2),
    B: stats.avg.B.toFixed(2),
    T: stats.avg.T.toFixed(2) // alpha channel stored as transparency
  });

  try{
    const res = await fetch('save_shape.php', { method:'POST', body:payload });
    const msg = await res.text();
    btnSave.textContent = 'Saved ✔';
    setTimeout(()=>btnSave.textContent='Save to DB', 1500);
    console.log(msg);
  }catch(err){
    btnSave.textContent = 'Save failed';
    setTimeout(()=>btnSave.textContent='Save to DB', 1500);
    console.error(err);
  }
});

// Initial size
fitCanvasToStage();
