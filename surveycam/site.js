const year = document.querySelector('[data-year]');
if (year) year.textContent = new Date().getFullYear();

const comparison = document.querySelector('.compare-frame');
if (comparison) {
  const slider = comparison.querySelector('input');
  const update = () => {
    comparison.style.setProperty('--split', slider.value + '%');
    slider.setAttribute('aria-valuetext', slider.value + '% before, ' + (100 - slider.value) + '% after');
    comparison.querySelector('.before-tag').hidden = slider.valueAsNumber < 25;
    comparison.querySelector('.after-tag').hidden = slider.valueAsNumber > 75;
  };
  slider.addEventListener('input', update);
  update();
}

const captions = {
  map: 'Map Pin shows the address and coordinates beside a road map or 2021 satellite image.',
  metrics: 'Field Metrics groups altitude, compass direction and available weather data.',
  site: 'Site Log puts the date and field notes together for repeat inspections.',
  minimal: 'Minimal Time keeps the timestamp clear while leaving room for the subject.',
  sheet: 'Project Sheet groups the location, visit notes and measurements for a handover.'
};
const choices = document.querySelectorAll('[data-template]');
choices.forEach(button => button.addEventListener('click', () => {
  const name = button.dataset.template;
  if (!Object.hasOwn(captions, name)) return;
  const sample = document.querySelector('#watermark-sample');
  sample.src = 'assets/watermark-' + name + '.png';
  sample.alt = button.textContent + ' watermark on a sample site photo';
  document.querySelector('#template-note').textContent = captions[name];
  choices.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
}));
