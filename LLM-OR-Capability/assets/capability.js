'use strict';

for (const figure of document.querySelectorAll('[data-capability-axes]')) {
  const stage = figure.querySelector('.chart-stage');
  const canvas = stage.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) continue;

  let axes = JSON.parse(figure.dataset.capabilityAxes);
  const controls = figure.querySelector('.chart-modes');
  const tooltip = figure.querySelector('.chart-tooltip');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const english = document.documentElement.lang.startsWith('en');
  const format = new Intl.NumberFormat(english ? 'en-US' : 'zh-CN', {maximumFractionDigits: 3});
  const turn = 2 * Math.PI;
  let frame = 0;
  let progress = 1;
  let selected = -1;
  let plottedModels = [];
  let size, origin, orbit, deviceScale;

  function point(index, distance) {
    const bearing = index * turn / axes.length - Math.PI / 2;
    return [origin + distance * Math.cos(bearing), origin + distance * Math.sin(bearing)];
  }

  function trace(points, closed) {
    context.beginPath();
    let connected = false;
    for (const vertex of points) {
      if (!vertex) {
        connected = false;
        continue;
      }
      if (connected) context.lineTo(...vertex);
      else context.moveTo(...vertex);
      connected = true;
    }
    if (closed) context.closePath();
  }

  function radialRatio(key, axis, speedScale) {
    if (axis[key] === null) return null;
    if (key === 'base') return axis.maximum > 0 ? Math.min(1, axis.base / axis.maximum) : 0;
    return speedScale > 0 ? Math.min(1, Math.log10(1 + axis.infinity) / Math.log10(1 + speedScale)) : 0;
  }

  function renderSeries(record, key, line, fill, speedScale) {
    const points = record.axes.map((axis, index) => {
      const ratio = radialRatio(key, axis, speedScale);
      return ratio === null ? null : point(index, orbit * progress * ratio);
    });
    const complete = points.every(Boolean);
    const firstMissing = points.indexOf(null);
    const outline = complete ? points : [...points.slice(firstMissing + 1), ...points.slice(0, firstMissing)];
    trace(outline, complete);
    if (complete) {
      context.fillStyle = fill;
      context.fill();
    }
    context.strokeStyle = line;
    context.lineWidth = figure.dataset.compareView ? 2.45 : 2;
    context.setLineDash(figure.dataset.compareView && key === 'infinity' ? [7, 5] : []);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = line;
    for (const vertex of points) {
      if (!vertex) continue;
      const [x, y] = vertex;
      const marker = 3;
      trace([[x, y - marker], [x + marker, y], [x, y + marker], [x - marker, y]], true);
      context.fill();
    }
  }

  function render() {
    if (!size) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const mode = figure.dataset.chartMode || figure.dataset.compareView;
    const comparison = figure.dataset.compareView;
    const models = comparison ? JSON.parse(figure.dataset.compareAxes || '[]') : [{name: '', axes}];
    plottedModels = models;
    const modelSpeedMax = Math.max(0, ...models.flatMap(model => model.axes.map(axis => axis.infinity ?? 0)));
    const grid = dark ? '#485b82' : '#bbc6e1';
    const outline = dark ? '#6479a2' : '#8799bf';
    const ink = dark ? '#dce7ff' : '#293659';
    const accent = dark ? '#a9bbff' : '#4258a9';
    context.setTransform(deviceScale, 0, 0, deviceScale, 0, 0);
    context.clearRect(0, 0, size, size);

    const halo = context.createRadialGradient(origin, origin, 0, origin, origin, origin);
    halo.addColorStop(0, dark ? '#36498266' : '#8399f021');
    halo.addColorStop(.68, dark ? '#283d7e30' : '#8aa3f712');
    halo.addColorStop(1, dark ? '#171e2e00' : '#ffffff00');
    context.fillStyle = halo;
    context.fillRect(0, 0, size, size);
    context.lineJoin = 'round';
    for (const ring of [.25, .5, .75, 1, 1.14]) {
      trace(axes.map((_, index) => point(index, orbit * ring)), true);
      context.lineWidth = ring === 1 ? 1.5 : 1;
      context.strokeStyle = ring >= 1 ? outline : grid;
      context.stroke();
    }
    for (const [index] of axes.entries()) {
      trace([point(index, 0), point(index, orbit * 1.14)], false);
      context.strokeStyle = index === selected ? accent : grid;
      context.lineWidth = index === selected ? 2 : 1;
      context.stroke();
      for (const step of [-1 / 3, -1 / 6, 1 / 6, 1 / 3]) {
        trace([point(index + step, orbit * 1.17), point(index + step, orbit * 1.21)], false);
        context.strokeStyle = outline;
        context.lineWidth = 1;
        context.stroke();
      }
    }

    for (const model of models) {
      const baseLine = model.color || (dark ? '#a6a4ff' : '#5649be');
      const speedLine = model.color || (dark ? '#ffca80' : '#a5620a');
      const opacity = comparison ? '16' : '2b';
      if (mode !== 'infinity') {
        renderSeries(model, 'base', baseLine, baseLine + (comparison ? opacity : (dark ? '36' : '2b')), modelSpeedMax);
      }
      if (mode !== 'base') {
        renderSeries(model, 'infinity', speedLine, speedLine + (comparison ? opacity : (dark ? '25' : '26')), modelSpeedMax);
      }
    }

    const font = Math.max(9.5, Math.min(15, size * .024));
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const [index, axis] of axes.entries()) {
      const [x, y] = point(index, orbit * 1.36);
      const label = axis.label.split(/[-\s]+/);
      const availableWidth = Math.max(font * 3, 2 * Math.min(x, size - x) - 8);
      context.fillStyle = selected === index ? accent : ink;
      for (const [line, text] of label.entries()) {
        context.font = `${line === 0 ? 700 : 600} ${line === 0 ? font : font * .8}px system-ui, sans-serif`;
        context.fillText(text, x, y + (line - (label.length - 1) / 2) * font, availableWidth);
      }
    }
  }

  function fit() {
    size = Math.round(stage.clientWidth);
    if (!size) return;
    deviceScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * deviceScale);
    canvas.height = canvas.width;
    origin = size / 2;
    orbit = size * .316;
    render();
  }

  function animate() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      progress = 1;
      render();
      return;
    }
    const start = performance.now();
    function grow(now) {
      const elapsed = Math.max(0, Math.min(1, (now - start) / 610));
      progress = 1 - (1 - elapsed) ** 3;
      render();
      if (elapsed < 1) frame = requestAnimationFrame(grow);
    }
    frame = requestAnimationFrame(grow);
  }

  function select(index) {
    if (selected === index) return;
    selected = index;
    const mode = figure.dataset.chartMode || figure.dataset.compareView;
    tooltip.hidden = index === -1;
    if (!tooltip.hidden) {
      const values = [axes[index].label];
      for (const model of plottedModels) {
        const axis = model.axes[index];
        const prefix = model.name ? `${model.name}: ` : '';
        if (mode !== 'infinity' && axis.base !== null) values.push(`${prefix}${english ? 'Base' : '基础'} ${format.format(axis.base)} / ${axis.maximum}`);
        if (mode !== 'base' && axis.infinity !== null) values.push(`${prefix}Infinity ${format.format(axis.infinity)}`);
      }
      tooltip.textContent = values.join(' · ');
    }
    render();
  }

  function pick(event) {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left - origin;
    const y = event.clientY - box.top - origin;
    const distance = Math.hypot(x, y);
    const index = Math.round((Math.atan2(y, x) + Math.PI / 2) * axes.length / turn + axes.length) % axes.length;
    select(distance < orbit * .15 || distance > orbit * 1.56 ? -1 : index);
  }
  canvas.addEventListener('pointermove', pick);
  // Touch: a tap fires pointerdown without pointermove, and pointerleave fires on finger lift,
  // so select on pointerdown and keep the tooltip after a touch lifts.
  canvas.addEventListener('pointerdown', pick);
  canvas.addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') return;
    select(-1);
  });

  if (controls) {
    const buttons = controls.querySelectorAll('button');
    for (const button of buttons) {
      button.addEventListener('click', () => {
        const mode = button.dataset.chartMode;
        if (figure.dataset.chartMode === mode) return;
        figure.dataset.chartMode = mode;
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        select(-1);
        animate();
      });
    }
    controls.hidden = false;
  }
  stage.hidden = false;
  if (!reducedMotion.matches) progress = 0;
  fit();
  new ResizeObserver(fit).observe(stage);
  new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
  figure.addEventListener('chartdatachange', () => {
    try { axes = JSON.parse(figure.dataset.capabilityAxes); } catch (error) { return; }
    select(-1);
    fit();
    if (progress < 1) animate();
  });
  const entrance = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    entrance.disconnect();
    animate();
  }, {threshold: .18});
  entrance.observe(stage);
}
