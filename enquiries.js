// Homepage forms and interactive examples. Loaded with defer.
(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const email = 'info@thescaleup360.com';
  const formKey = 'e7ec8f1e-afd2-4154-94c8-18dfb94c0417';

  function track(event, details = {}) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({event, ...details});
  }

  function focusOn(element) {
    if (!element.matches('input, textarea, select, button, a[href]')) element.tabIndex = -1;
    element.focus({preventScroll: true});
    const bounds = element.getBoundingClientRect();
    if (bounds.top < 96 || bounds.bottom > innerHeight) {
      element.scrollIntoView({block: 'center', behavior: 'instant'});
    }
  }

  function clearError(form, error) {
    error.replaceChildren();
    for (const input of form.querySelectorAll('[aria-invalid]')) {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  function invalid(input, error, message) {
    error.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', error.id);
    focusOn(input);
  }

  function contactInfo(form, error) {
    const {name, email} = form.elements;
    if (!name.value.trim()) return invalid(name, error, 'Please add your name so we know who we’re replying to.');
    if (!email.validity.valid || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value)) {
      return invalid(email, error, 'Please check your email address. We’ll need it to reply.');
    }
    return {name: name.value.trim(), address: email.value.trim()};
  }

  // Only a confirmed response counts as a lead. Leave the brief intact for retries.
  async function deliver(form, button, error, subject, address, message) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = 'Sending…';
    form.setAttribute('aria-busy', 'true');
    const abort = new AbortController();
    const timeout = setTimeout(() => abort.abort(), 20000);
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        signal: abort.signal,
        headers: {'Content-Type': 'application/json', Accept: 'application/json'},
        body: JSON.stringify({
          access_key: formKey,
          botcheck: form.elements.botcheck.checked,
          subject,
          from_name: 'The ScaleUp 360 website',
          replyto: address,
          message
        })
      });
      if (!response.ok || !(await response.json()).success) throw new Error('Delivery failed');
      return true;
    } catch {
      const link = document.createElement('a');
      link.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
      link.textContent = 'Send it by email';
      error.replaceChildren('Sorry, we can’t tell if that reached us. ', link, ' or write to ' + email + '.');
      if (form.getClientRects().length) focusOn(link);
      return false;
    } finally {
      clearTimeout(timeout);
      form.removeAttribute('aria-busy');
      button.disabled = false;
      button.textContent = label;
    }
  }

  const services = new Map([
    ['performance-marketing', 'Performance marketing'],
    ['creative-studio', 'Ad creatives & static design'],
    ['website-development', 'New website'],
    ['website-maintenance', 'Website maintenance'],
    ['automation', 'Automation']
  ]);
  const projects = new Map([
    ['astorion', 'Astorion'],
    ['sailor-australia', 'Sailor Australia'],
    ['charles-prints', 'Charles Prints'],
    ['cavemart', 'Cave Mart'],
    ['glomelo', 'Glomelo'],
    ['data-automation', 'J Wagner’s Google Sheets tracker']
  ]);
  const prompts = {
    'Automation': 'Which task takes up most of your time?',
    'Performance marketing': 'What do you sell, and where do you advertise now?',
    'New website': 'What should visitors be able to do on your site?',
    'Website maintenance': 'What needs fixing or updating on your site?',
    'Video / Reels / Motion graphics': 'What would you like the video to show?',
    'Sound design': 'What do you need sound for?',
    'Ad creatives & static design': 'Which product or campaign is the design for?',
    'Monthly social media content': 'Where do you post, and how often?'
  };

  function setupQuote(form) {
    const steps = [...form.querySelectorAll('.fs')];
    const markers = form.querySelectorAll('.stp i');
    const boxes = [...form.querySelectorAll('.ck input')];
    const back = byId('fb'), next = byId('fn');
    const error = byId('ferr'), confirmation = byId('ok');
    const context = byId('project-context'), summary = byId('sum');
    let step = 0, project = '', started = false, sent = false;

    next.type = 'submit';
    form.elements.msg.required = true;
    error.setAttribute('role', 'alert');
    confirmation.setAttribute('role', 'status');
    const selected = () => boxes.filter(box => box.checked).map(box => box.value);
    function eventData() {
      return {quote_project: project || 'General', quote_services: selected().join(', ')};
    }
    function start() {
      if (!started) track('quote_start', eventData());
      started = true;
    }

    function show(current) {
      step = current;
      clearError(form, error);
      steps.forEach((panel, index) => {
        panel.hidden = index !== step;
        panel.classList.toggle('on', index === step);
      });
      markers.forEach((marker, index) => marker.classList.toggle('on', index <= step));
      back.style.visibility = step ? 'visible' : 'hidden';
      next.textContent = step ? 'Send enquiry' : 'Next';
      const choices = selected();
      byId('brief-label').textContent = choices.length === 1
        ? prompts[choices[0]] : 'What are you hoping to get done?';
      summary.hidden = step === 0;
      summary.replaceChildren(...choices.map(value => {
        const item = document.createElement('span');
        item.textContent = value;
        return item;
      }));
    }

    function prepare(choices, reference = '') {
      if (next.disabled) return;
      if (sent) {
        for (const child of form.children) child.hidden = false;
        form.reset();
        sent = false;
      }
      confirmation.hidden = true;
      project = reference;
      context.textContent = project ? 'You were looking at ' + project + '.' : '';
      context.hidden = !project;
      started = false;
      boxes.forEach(box => { box.checked = choices.includes(box.value); });
      show(choices.length === 1 ? 1 : 0);
      if (step || project) start();
    }

    const params = new URLSearchParams(location.search);
    const service = services.get(params.get('service'));
    prepare(service ? [service] : [], projects.get(params.get('project')));
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href="#contact"]');
      if (!link || link.id === 'qgo' || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const {service, project: reference} = link.dataset;
      if (service || reference) {
        const choice = services.get(service) || boxes.find(box => box.value === service)?.value;
        const name = projects.get(reference) || [...projects.values()].find(value => value === reference);
        prepare(choice ? [choice] : [], name);
      } else if (sent) {
        prepare([]);
      }
    });

    form.addEventListener('input', () => clearError(form, error));
    back.addEventListener('click', () => {
      show(0);
      focusOn(boxes.find(box => box.checked) || boxes[0]);
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (next.disabled || sent) return;
      clearError(form, error);
      if (!selected().length) {
        show(0);
        return invalid(boxes[0], error, 'Pick at least one so we know where to start.');
      }
      if (!step) {
        start();
        show(1);
        focusOn(form.elements.msg);
        return;
      }
      const brief = form.elements.msg.value.trim();
      if (!brief) return invalid(form.elements.msg, error, 'Tell us a little about your project first.');
      const person = contactInfo(form, error);
      if (!person) return;
      const message = [
        'Services: ' + selected().join(', '),
        'Portfolio reference: ' + (project || 'General enquiry'),
        'Project brief: ' + brief,
        'Name: ' + person.name,
        'Email: ' + person.address
      ].join('\n');
      back.disabled = true;
      sent = await deliver(form, next, error, 'New quote request — ' + person.name, person.address, message);
      back.disabled = false;
      if (!sent) return;
      track('quote_submit', eventData());
      track('generate_lead', {form_type: 'quote', ...eventData()});
      for (const child of form.children) child.hidden = child !== confirmation;
      confirmation.textContent = 'Thanks, ' + person.name + '. We’ve got your message and we’ll email you back.';
      focusOn(confirmation);
    });
    return prepare;
  }

  function setupVectorDemo(frame) {
    const slider = frame.querySelector('.vx-range');
    const toggle = byId('vx-tg');
    slider.hidden = toggle.hidden = byId('vx-hint').hidden = false;
    function update() {
      const position = slider.valueAsNumber;
      frame.style.setProperty('--p', position + '%');
      frame.dataset.edge = position < 14 ? 'l' : position > 86 ? 'r' : '';
      slider.setAttribute('aria-valuetext', position + '% original, ' + (100 - position) + '% vector');
    }
    slider.addEventListener('input', update);
    toggle.addEventListener('click', () => {
      const active = frame.classList.toggle('nodes');
      toggle.setAttribute('aria-pressed', String(active));
      toggle.textContent = active ? 'Hide anchor points' : 'Show anchor points';
      if (active && slider.valueAsNumber > 30) slider.value = 12;
      update();
    });
    update();
  }

  function setupVectorForm(form) {
    const dialog = byId('vxd'), open = byId('vx-open');
    const error = byId('vxerr'), button = byId('vxsend');
    const fields = form.querySelector('.vx-fields'), done = form.querySelector('.vx-done');
    if (!dialog.showModal) return; // The trigger links directly to email without native dialog support.
    done.hidden = true;
    open.addEventListener('click', event => {
      event.preventDefault();
      dialog.showModal();
      track('vector_request_open');
    });
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (!dialog.classList.contains('sent')) return;
      form.reset();
      fields.hidden = false;
      done.hidden = true;
      dialog.classList.remove('sent');
      dialog.setAttribute('aria-labelledby', 'vxd-h');
    });
    form.addEventListener('input', () => clearError(form, error));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (button.disabled || fields.hidden) return;
      clearError(form, error);
      const person = contactInfo(form, error);
      if (!person) return;
      const {link, need, notes} = form.elements;
      const url = link.value.trim();
      if (url && (!link.validity.valid || !/^https?:\/\//i.test(url))) {
        return invalid(link, error, 'Use a link starting with https:// or leave this field blank.');
      }
      const message = [
        'Request: Logo vectorization',
        'What it needs: ' + need.value,
        'File link: ' + (url || 'None, the customer may email the file'),
        'Notes: ' + (notes.value.trim() || 'None'),
        'Name: ' + person.name,
        'Email: ' + person.address
      ].join('\n');
      if (!await deliver(form, button, error, 'Vectorization request from ' + person.name, person.address, message)) return;
      dialog.classList.add('sent');
      fields.hidden = true;
      done.hidden = false;
      done.id = 'vx-confirmation';
      dialog.setAttribute('aria-labelledby', done.id);
      if (dialog.open) focusOn(done);
      track('vector_request_submit');
      track('generate_lead', {form_type: 'vectorization'});
    });
  }

  function setupQuiz(quiz, prepareQuote) {
    const steps = [...quiz.querySelectorAll('.qstep')];
    const back = byId('qback'), count = byId('qcount');
    const answers = {};
    let current = 0, pending = false, choices = [];
    const options = {
      pm: ['Performance marketing', 'Paid ads', 'Check which ads lead to orders or enquiries before increasing your spend.'],
      cr: ['Ad creatives & static design', 'Ad design', 'Test different product photos and offers in your ads.'],
      vid: ['Video / Reels / Motion graphics', 'Short videos', 'Show how your product works or answer a common question.'],
      soc: ['Monthly social media content', 'Social posts', 'Plan a month of posts around your products and customer questions.'],
      web: ['New website', 'Website', 'Make it easier to find a product, place an order or request a quote.'],
      aut: ['Automation', 'Customer replies', 'Automate routine answers and pass anything unusual to your team.'],
      mnt: ['Website maintenance', 'Site maintenance', 'Check page speed, forms and checkout for issues that stop visitors.']
    };
    function recommend() {
      const budget = Number(answers.budget);
      let list = {
        sales: ['web', 'pm', 'cr'],
        ads: ['pm', 'cr', 'vid'],
        content: ['cr', 'vid', 'soc'],
        site: ['web', 'mnt', 'pm'],
        time: ['aut', 'soc', 'pm']
      }[answers.pain];
      if (!budget) list = ['soc', ...list.filter(key => key !== 'pm'), 'cr'];
      if (budget >= 2 && !list.includes('pm')) list.unshift('pm');
      if (answers.type === 'new') list.push('web');
      if (answers.type === 'b2b') list.push('aut');
      const priorities = [...new Set(list)].slice(0, 4);
      choices = priorities.map(key => options[key][0]);
      byId('qintro').textContent = 'If something here doesn’t fit, you can change it before you ask for a quote.';
      byId('recs').replaceChildren(...priorities.map(key => {
        const item = document.createElement('div');
        item.className = 'rec';
        const label = document.createElement('b'), text = document.createElement('span');
        label.textContent = options[key][1];
        text.textContent = options[key][2];
        item.append(label, text);
        return item;
      }));
    }
    function show(index, moveFocus = true) {
      current = index;
      if (index === 3) recommend();
      steps.forEach((step, i) => {
        step.hidden = i !== index;
        step.classList.toggle('on', i === index);
      });
      quiz.querySelector('.qbar i').style.width = (index / 3 * 100) + '%';
      back.style.visibility = index ? 'visible' : 'hidden';
      count.textContent = index < 3 ? 'Question ' + (index + 1) + ' of 3' : '';
      if (moveFocus) focusOn(steps[index].querySelector('h3'));
    }
    for (const button of quiz.querySelectorAll('.opt')) {
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        const step = button.closest('.qstep');
        if (pending || step !== steps[current]) return;
        pending = true;
        answers[step.dataset.k] = button.dataset.v;
        for (const option of step.querySelectorAll('.opt')) {
          option.classList.toggle('on', option === button);
          option.setAttribute('aria-pressed', String(option === button));
        }
        // Keep this question in place briefly so a double click only selects one answer.
        setTimeout(() => { show(current + 1); pending = false; }, 260);
      });
    }
    back.addEventListener('click', () => {
      if (!pending && current > 0) show(current - 1);
    });
    byId('qre').addEventListener('click', () => {
      for (const button of quiz.querySelectorAll('.opt')) {
        button.classList.remove('on');
        button.setAttribute('aria-pressed', 'false');
      }
      for (const key of Object.keys(answers)) delete answers[key];
      show(0);
    });
    byId('qgo').addEventListener('click', () => prepareQuote(choices));
    show(0, false);
  }

  function setupCalculator() {
    const inputs = ['r1', 'r2', 'r3'].map(byId);
    const money = amount => '$' + Math.round(amount).toLocaleString('en-AU');
    function calculate() {
      const [spend, order, roas] = inputs.map(input => input.valueAsNumber);
      const values = [money(spend), money(order), roas.toFixed(1) + '×'];
      inputs.forEach((input, i) => {
        byId('o' + (i + 1)).textContent = values[i];
        input.setAttribute('aria-valuetext', values[i]);
        input.style.setProperty('--p', (input.value - input.min) / (input.max - input.min) * 100 + '%');
      });
      const revenue = spend * roas;
      const remaining = revenue - spend;
      byId('c1').textContent = money(revenue);
      byId('c2').textContent = Math.round(revenue / order).toLocaleString('en-AU');
      byId('c3').textContent = (remaining < 0 ? '−' : '') + money(Math.abs(remaining));
      byId('c3').classList.toggle('negative', remaining < 0);
    }
    inputs.forEach(input => input.addEventListener('input', calculate));
    calculate();
  }

  function setupDemo() {
    const replies = [
      'What’s your order number? I’ll use it to find your tracking link.',
      'Which product and how many do you need? For custom printing, please include your design.',
      'Yes, we ship across Australia. What’s your postcode? I can check the delivery estimate.',
      'Which product are you looking at? I can send you its size guide.'
    ];
    const box = byId('msgs');
    box.setAttribute('role', 'log');
    box.setAttribute('aria-label', 'Example customer conversation');
    function message(type, text) {
      const bubble = document.createElement('div');
      bubble.className = 'm ' + type;
      bubble.textContent = text;
      box.append(bubble);
    }
    document.querySelectorAll('#qs button').forEach((button, i) => {
      button.addEventListener('click', () => {
        message('u', button.textContent.trim());
        message('b', replies[i]);
        box.scrollTop = box.scrollHeight;
      });
    });
  }

  const prepareQuote = byId('f') && setupQuote(byId('f'));
  if (byId('quiz') && prepareQuote) setupQuiz(byId('quiz'), prepareQuote);
  if (byId('vx-frame')) setupVectorDemo(byId('vx-frame'));
  if (byId('vxf')) setupVectorForm(byId('vxf'));
  if (byId('calculator')) setupCalculator();
  if (byId('demo')) setupDemo();
})();
