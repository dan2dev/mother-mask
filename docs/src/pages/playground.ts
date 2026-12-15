import { bind, bindDecimal, formatDecimalValue, process, unmaskDecimal } from 'mother-mask'
import { CopyButton } from '../components/CodeBlock.ts'
import { builderDefaults, builderPresets, BuilderError, compileBuilder, stepBuilderNumber, type BuilderValues, type BuiltMask } from '../lib/mask-builder.ts'
import { FRAMEWORKS, isFramework } from '../content/frameworks.ts'
import { BUILDER_STORAGE_KEY, parseBuilderState, type BuilderState } from '../lib/builder-state.ts'
import { builderCode } from '../lib/builder-code.ts'
import { paint } from '../lib/framework.ts'
import { href } from '../router/url.ts'

function FieldError(id: string) {
  return p({ id: `${id}-error`, className: 'builder-field-error', hidden: true })
}

function Field(name: keyof typeof builderDefaults, title: string, help = '', type = 'text') {
  return div(
    { className: 'builder-field' },
    label({ htmlFor: `builder-${name}` }, title),
    input({ id: `builder-${name}`, name, type, value: String(builderDefaults[name]), autocomplete: 'off', spellcheck: false, ...(type === 'number' ? { min: name === 'numberPlaces' ? '1' : '0', max: '100', step: '1' } : {}), 'aria-invalid': 'false', 'aria-describedby': help ? `builder-${name}-help` : undefined }),
    help ? p({ className: 'builder-help', id: `builder-${name}-help` }, help) : null,
    FieldError(`builder-${name}`),
  )
}

function NumberField(name: 'decimalPlaces' | 'numberPlaces', title: string, help: string) {
  return div(
    { className: 'builder-field builder-number-field' },
    div(
      label({ htmlFor: `builder-${name}` }, title),
      p({ className: 'builder-help', id: `builder-${name}-help` }, help),
    ),
    div(
      { className: 'builder-stepper' },
      button({ type: 'button', 'data-step-field': name, 'data-step': '-1', 'aria-label': `Decrease ${title.toLowerCase()}` }, '−'),
      input({ id: `builder-${name}`, name, type: 'number', inputmode: 'numeric', min: name === 'numberPlaces' ? '1' : '0', max: '100', step: '1', value: builderDefaults[name], placeholder: 'Any', 'aria-invalid': 'false', 'aria-describedby': `builder-${name}-help` }),
      button({ type: 'button', 'data-step-field': name, 'data-step': '1', 'aria-label': `Increase ${title.toLowerCase()}` }, '+'),
    ),
    button({ type: 'button', className: 'builder-text-button builder-number-clear', 'data-clear-number': name, 'aria-label': `Remove ${title.toLowerCase()} limit` }, 'No limit'),
    FieldError(`builder-${name}`),
  )
}

function PresetPicker() {
  return details(
    { className: 'builder-presets', id: 'builder-presets' },
    summary(
      span({ className: 'builder-preset-copy' }, small('Starting example'), span({ id: 'builder-preset-name' }, builderPresets[0]!.label), code({ id: 'builder-preset-sample' }, builderPresets[0]!.formatted)),
      span({ className: 'builder-preset-change' }, 'Change'),
    ),
    div(
      { className: 'builder-preset-browser' },
      div(
        { role: 'search', className: 'builder-field' },
        label({ htmlFor: 'builder-preset-search' }, 'Find an example'),
        input({ id: 'builder-preset-search', type: 'search', name: 'presetSearch', placeholder: 'Phone, date, currency…', autocomplete: 'off', spellcheck: false }),
      ),
      div(
        { className: 'builder-preset-list' },
        ...[...new Set(builderPresets.map((preset) => preset.category))].map((category) => div(
          { className: 'builder-preset-group' },
          h3(category),
          ...builderPresets.filter((preset) => preset.category === category).map((preset) => button(
            { type: 'button', className: 'builder-preset-option', 'data-preset': preset.id, 'data-search': `${preset.label} ${preset.category} ${preset.formatted} ${preset.description ?? ''} ${Object.keys(preset.settings).join(' ')}`.toLowerCase(), 'aria-pressed': String(preset.id === 'phone') },
            span(preset.label), code(preset.formatted), preset.description ? small(preset.description) : null,
          )),
        )),
        p({ id: 'builder-preset-empty', className: 'builder-help', hidden: true, role: 'status' }, 'No examples match. Try “date” or “currency”.'),
      ),
    ),
  )
}

function Toggle(name: keyof typeof builderDefaults, title: string, help = '') {
  return div(
    { className: 'builder-toggle' },
    input({ id: `builder-${name}`, name, type: 'checkbox', checked: Boolean(builderDefaults[name]) }),
    label({ htmlFor: `builder-${name}` }, span(title), help ? small(help) : null),
  )
}

function Choice(name: keyof typeof builderDefaults, title: string, choices: readonly string[]) {
  return div(
    { className: 'builder-field' },
    label({ htmlFor: `builder-${name}` }, title),
    select({ id: `builder-${name}`, name }, ...choices.map((value) => option({ value, selected: value === builderDefaults[name] }, value))),
  )
}

function PatternField(name: 'mask' | 'alternateMask', title: string) {
  return div(
    { className: 'builder-field' },
    label({ htmlFor: `builder-${name}` }, title),
    input({ id: `builder-${name}`, className: 'builder-pattern-input', name, type: 'text', value: builderDefaults[name], autocomplete: 'off', spellcheck: false, 'aria-invalid': 'false', 'aria-describedby': `builder-${name}-help` }),
    p({ className: 'builder-help builder-pattern-key', id: `builder-${name}-help` }, span(code('9'), ' Digit'), span(code('Z'), ' Letter'), span(code('A'), ' Either')),
    details(
      { className: 'builder-alternatives', id: `builder-${name}-alternatives` },
      summary('Alternative lengths'),
      label({ htmlFor: `builder-${name}-extra` }, 'Additional patterns'),
      textarea({ id: `builder-${name}-extra`, name: `${name}Extra`, rows: 2, spellcheck: false, 'aria-describedby': `builder-${name}-extra-help` }),
      p({ className: 'builder-help', id: `builder-${name}-extra-help` }, 'One pattern per line. The mask switches as the value grows.'),
    ),
    FieldError(`builder-${name}`),
  )
}

function TokenRow() {
  const textField = (name: string, title: string, value: string, help: string) => div(
    { className: 'builder-field' },
    label({ htmlFor: `builder-token-${name}-0` }, title),
    input({ id: `builder-token-${name}-0`, name: `token-${name}`, value, type: 'text', autocomplete: 'off', spellcheck: false, 'aria-invalid': 'false', 'aria-describedby': `builder-token-${name}-0-help` }),
    p({ id: `builder-token-${name}-0-help`, className: 'builder-help' }, help),
    FieldError(`builder-token-${name}-0`),
  )
  const check = (name: string, title: string) => div(
    { className: 'builder-toggle' },
    input({ id: `builder-token-${name}-0`, name: `token-${name}`, type: 'checkbox' }),
    label({ htmlFor: `builder-token-${name}-0` }, title),
  )
  return div(
    { className: 'builder-token' },
    textField('key', 'Character in your mask', '', 'Use one character, such as H. Add it to your mask, for example HH-HH.'),
    div(
      { className: 'builder-field' },
      label({ htmlFor: 'builder-token-characters-0' }, 'Allowed characters'),
      select(
        { id: 'builder-token-characters-0', name: 'token-characters' },
        option({ value: '[A-Za-z]' }, 'Letters (A–Z, a–z)'),
        option({ value: '[0-9]' }, 'Digits (0–9)'),
        option({ value: '[A-Za-z0-9]' }, 'Letters and digits'),
        option({ value: '[A-Fa-f0-9]' }, 'Hexadecimal (0–9, A–F, a–f)'),
        option({ value: 'custom' }, 'Custom regular expression…'),
      ),
    ),
    div(
      { className: 'builder-token-custom', hidden: true },
      textField('match', 'Regular expression', '[A-Za-z]', 'Matches one typed character. Example: [A-Fa-f0-9] accepts hexadecimal characters.'),
      check('ignore-case', 'Ignore letter case (a matches A)'),
      check('unicode', 'Use Unicode matching'),
      details(
        { className: 'builder-regex-options' }, summary('Other regular-expression modifiers'),
        textField('flags', 'Additional modifiers (optional)', '', 'Usually leave this blank. The checkboxes add i (ignore case) and u (Unicode). Other JavaScript regex flags go here.'),
        a({ href: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions#advanced_searching_with_flags', target: '_blank', rel: 'noreferrer' }, 'Regular-expression modifier reference'),
      ),
    ),
    div(
      { className: 'builder-field' },
      label({ htmlFor: 'builder-token-transform-0' }, 'Letter case'),
      select({ id: 'builder-token-transform-0', name: 'token-transform' }, option({ value: 'none' }, 'Keep as typed'), option({ value: 'uppercase' }, 'Convert to uppercase'), option({ value: 'lowercase' }, 'Convert to lowercase')),
      p({ className: 'builder-help' }, 'With a custom expression, allow both letter cases before converting case.'),
    ),
    button({ type: 'button', className: 'builder-text-button', 'data-remove-token': '' }, 'Remove character'),
  )
}

function GeneratedCode(filename: string, id: string, source: string) {
  return div(
    { className: 'code-block' },
    div({ className: 'code-chrome' }, span({ className: 'code-chrome-filename' }, filename), CopyButton(`Copy ${filename}`)),
    pre({ className: 'shiki', tabindex: '0' }, code({ id }, source)),
  )
}

export function view() {
  const initial = compileBuilder({ ...builderDefaults, tokens: [] })
  const initialValue = process(builderPresets[0]!.sample, builderDefaults.mask)
  return div(
    { className: 'page builder', 'data-mobile-view': 'configure', onMount: setup },
    section(
      { id: 'playground' },
      div(
        { className: 'builder-intro' },
        div(
          h1({ className: 'page-title' }, 'Mask playground'),
          p({ className: 'section-sub' }, 'Build and test an input mask, then copy the code.'),
        ),
      ),
      div(
        { className: 'builder-mobile-switch', role: 'group', 'aria-label': 'Playground view' },
        button({ type: 'button', 'data-mobile-view': 'configure', 'aria-pressed': 'true', 'aria-controls': 'builder-form' }, 'Configure'),
        button({ type: 'button', 'data-mobile-view': 'preview', 'aria-pressed': 'false', 'aria-controls': 'builder-result' }, 'Preview & code'),
      ),
      div(
        { className: 'builder-layout' },
        form(
          { id: 'builder-form', className: 'builder-settings', action: href('playground'), 'aria-labelledby': 'builder-settings-heading', novalidate: true },
          div({ className: 'builder-section-title' }, h2({ id: 'builder-settings-heading' }, 'Configuration'), button({ id: 'builder-reset', type: 'button', className: 'builder-text-button' }, 'Reset')),
          div(
            { className: 'builder-settings-body' },
            PresetPicker(),
            p({ id: 'builder-preset-description', className: 'builder-help', hidden: true }),
            fieldset(
              { className: 'builder-kind' }, legend('Mask type'),
              div(
                div({ className: 'builder-kind-choice' }, input({ id: 'builder-kind-pattern', name: 'kind', type: 'radio', value: 'pattern', checked: true }), label({ htmlFor: 'builder-kind-pattern' }, 'Pattern')),
                div({ className: 'builder-kind-choice' }, input({ id: 'builder-kind-decimal', name: 'kind', type: 'radio', value: 'decimal' }), label({ htmlFor: 'builder-kind-decimal' }, 'Number / currency')),
              ),
            ),
            fieldset(
              { id: 'builder-pattern-settings' }, legend('Pattern options'),
              PatternField('mask', 'Mask pattern'),
              p({ className: 'builder-help' }, a({ href: href('patterns') }, 'Full pattern syntax')),
              details(
                { className: 'builder-behavior' }, summary('Typing behavior'),
                Toggle('segmented', 'Keep groups separate while editing', 'Editing one group keeps the characters in the other groups in place. Turn off to let characters shift across separators.'),
                Toggle('eager', 'Add punctuation as I type', 'Insert the next space, slash, or dash when the current group is full.'),
              ),
            ),
            fieldset(
              { id: 'builder-decimal-settings', hidden: true, disabled: true }, legend('Decimal options'),
              NumberField('decimalPlaces', 'Decimal places', 'Fixed precision, or no limit.'),
              NumberField('numberPlaces', 'Integer digits', 'Optional. Limits width and pads with zeros.'),
              div({ className: 'builder-field-pair' }, Field('prefix', 'Prefix', 'Before the number: $ or R$.'), Field('suffix', 'Suffix', 'After the number: € or %.')),
              details(
                { className: 'builder-behavior' }, summary('Separators & typing'),
                div({ className: 'builder-field-pair' }, Field('separator', 'Thousands separator'), Field('decimalSeparator', 'Decimal separator')),
                Toggle('grouping', 'Group thousands'),
                Toggle('allowNegative', 'Allow negative values'),
                Toggle('allowDecimalPush', 'Shift digits when decimal places are full', 'Typing another digit shifts the number left, like a calculator. Requires fixed decimal places.'),
              ),
            ),
            details(
              { className: 'builder-advanced' }, summary('More options'),
              div(
                { id: 'builder-pattern-advanced' },
                fieldset(
                  {}, legend('Custom characters'),
                  p({ className: 'builder-help' }, 'The built-in 9, Z, and A cover most masks. Define another character only when you need different rules.'),
                  div({ id: 'builder-tokens' }, TokenRow()),
                  button({ id: 'builder-add-token', type: 'button', className: 'builder-text-button' }, 'Add custom character'),
                ),
                fieldset(
                  {}, legend('Choose a mask by its value'),
                  Toggle('dynamic', 'Switch masks for a matching prefix', 'Use the alternative mask when the typed characters start with the text below.'),
                  div({ id: 'builder-dynamic-settings', hidden: true }, Field('startsWith', 'Starts with'), PatternField('alternateMask', 'Alternative mask')),
                ),
              ),
              fieldset(
                {}, legend('Browser input settings'),
                Field('autocomplete', 'Autocomplete', 'For example: off, on, tel, or postal-code.'),
                Choice('autocorrect', 'Autocorrect', ['off', 'on']),
                Choice('autocapitalize', 'Autocapitalize', ['off', 'on', 'none', 'sentences', 'words', 'characters']),
                Toggle('spellcheck', 'Spellcheck'),
              ),
              fieldset({}, legend('Value changes'), Toggle('onChange', 'Include a value-change callback', 'Logs the value through the selected framework’s callback.')),
            ),
            p({ id: 'builder-error', className: 'builder-announcer', role: 'status', 'aria-live': 'polite' }),
            p({ id: 'builder-setting-status', className: 'builder-announcer', role: 'status' }),
          ),
        ),
        div(
          { id: 'builder-result', className: 'builder-result' },
          div(
            { className: 'builder-preview', 'aria-labelledby': 'builder-preview-heading' },
            div({ className: 'builder-section-title' }, h2({ id: 'builder-preview-heading' }, 'Live preview'), span({ id: 'builder-state' }, 'Up to date')),
            div(
              { className: 'builder-preview-body' },
              div({ className: 'builder-preview-label' }, label({ htmlFor: 'builder-preview' }, 'Test value'), button({ id: 'builder-clear', type: 'button', className: 'builder-text-button' }, 'Clear input')),
              input({ id: 'builder-preview', name: 'preview', type: 'text', value: initialValue, placeholder: 'Type your own value…', 'aria-describedby': 'builder-preview-help' }),
              p({ className: 'builder-help', id: 'builder-preview-help' }, 'Type, paste, or edit the sample. Your settings apply instantly.'),
              dl(
                { className: 'builder-output' },
                div(dt('Formatted value'), dd(output({ id: 'builder-value' }, initialValue))),
                div({ id: 'builder-number-row', hidden: true }, dt('Numeric value'), dd(output({ id: 'builder-number' }, '—'))),
              ),
            ),
          ),
          div(
            { className: 'builder-code', 'aria-labelledby': 'builder-code-heading' },
            div(
              { className: 'builder-section-title' },
              h2({ id: 'builder-code-heading' }, 'Generated code'),
              div(
                { className: 'builder-framework' },
                label({ htmlFor: 'builder-framework' }, 'Framework'),
                select({ id: 'builder-framework', name: 'framework' }, ...FRAMEWORKS.map((framework) => option({ value: framework.id }, framework.id === 'vanilla' ? 'Vanilla TypeScript' : framework.label))),
              ),
              div(
                { id: 'builder-code-formats', className: 'builder-code-formats', role: 'group', 'aria-label': 'Code format' },
                button({ type: 'button', 'data-code-format': 'script', 'aria-pressed': 'true', 'aria-controls': 'builder-script-panel' }, 'TypeScript'),
                button({ type: 'button', 'data-code-format': 'html', 'aria-pressed': 'false', 'aria-controls': 'builder-html-panel' }, 'HTML'),
              ),
            ),
            div({ id: 'builder-script-panel' }, GeneratedCode('main.ts', 'builder-script', initial.script)),
            div({ id: 'builder-html-panel', hidden: true }, GeneratedCode('index.html', 'builder-html', initial.html)),
            p({ className: 'builder-code-help' }, span({ id: 'builder-code-hint' }, 'Add the HTML input, then run the TypeScript. '), a({ id: 'builder-code-guide', href: href('quick-start') }, 'Installation guide')),
            p({ id: 'builder-code-status', className: 'builder-code-status', role: 'status', hidden: true }),
          ),
        ),
      ),
    ),
  )
}

function setup(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>('#builder-form')!
  const preview = root.querySelector<HTMLInputElement>('#builder-preview')!
  const presetPicker = root.querySelector<HTMLDetailsElement>('#builder-presets')!
  const presetSearch = root.querySelector<HTMLInputElement>('#builder-preset-search')!
  const tokenList = root.querySelector<HTMLElement>('#builder-tokens')!
  const tokenTemplate = tokenList.firstElementChild!.cloneNode(true) as HTMLElement
  const error = root.querySelector<HTMLElement>('#builder-error')!
  const status = root.querySelector<HTMLElement>('#builder-state')!
  const valueOutput = root.querySelector<HTMLElement>('#builder-value')!
  const numberOutput = root.querySelector<HTMLElement>('#builder-number')!
  const controller = new AbortController()
  const { signal } = controller
  let dispose: (() => void) | undefined
  let current: BuiltMask | undefined
  let pendingError: BuilderError | undefined
  let tokenId = 0
  let codeVersion = 0
  const frameworkSelect = root.querySelector<HTMLSelectElement>('#builder-framework')!

  function controls() {
    return root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input[name], select[name], textarea[name]')
  }

  function saveState() {
    const fields: BuilderState['fields'] = Object.create(null)
    for (const control of controls()) {
      const value = control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type) ? control.checked : control.value
      ;(fields[control.name] ??= []).push(value)
    }
    const state: BuilderState = {
      version: 1,
      fields,
      preset: root.querySelector<HTMLButtonElement>('[data-preset][aria-pressed="true"]')?.dataset.preset ?? 'custom',
      details: [...root.querySelectorAll('details')].map((details) => details.open),
      codeFormat: root.querySelector<HTMLElement>('#builder-html-panel')!.hidden ? 'script' : 'html',
      mobileView: root.dataset.mobileView === 'preview' ? 'preview' : 'configure',
    }
    try { localStorage.setItem(BUILDER_STORAGE_KEY, JSON.stringify(state)) } catch { /* Keep editing when browser storage is unavailable. */ }
  }

  function restoreState() {
    let saved: BuilderState | undefined
    try { saved = parseBuilderState(localStorage.getItem(BUILDER_STORAGE_KEY)) } catch { /* Browser storage may be disabled. */ }
    if (!saved) return false
    tokenList.replaceChildren()
    for (const _ of saved.fields['token-key'] ?? []) appendToken()
    const indexes: Record<string, number> = Object.create(null)
    for (const control of controls()) {
      const index = indexes[control.name] ?? 0
      indexes[control.name] = index + 1
      const value = saved.fields[control.name]?.[index]
      if (control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type)) {
        if (typeof value === 'boolean') control.checked = value
      } else if (typeof value === 'string') {
        if (!(control instanceof HTMLSelectElement) || [...control.options].some((option) => option.value === value)) control.value = value
      }
    }
    setPreset(saved.preset)
    filterPresets()
    update(true)
    // Preserve partial decimal input and unfinished drafts exactly as they were typed.
    const value = saved.fields.preview?.[0]
    if (typeof value === 'string') { preview.value = value; report() }
    root.querySelectorAll('details').forEach((details, index) => { details.open = saved.details[index] ?? false })
    const format = frameworkSelect.value === 'vanilla' ? saved.codeFormat : 'script'
    show('builder-script-panel', format === 'script')
    show('builder-html-panel', format === 'html')
    root.querySelectorAll<HTMLButtonElement>('[data-code-format]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.codeFormat === format)))
    root.dataset.mobileView = saved.mobileView
    root.querySelectorAll<HTMLButtonElement>('button[data-mobile-view]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mobileView === saved.mobileView)))
    return true
  }

  function renderCode(built: BuiltMask) {
    const framework = isFramework(frameworkSelect.value) ? frameworkSelect.value : 'vanilla'
    const sample = builderCode(built, framework, (form.elements.namedItem('onChange') as HTMLInputElement).checked)
    const script = root.querySelector<HTMLElement>('#builder-script')!
    const html = root.querySelector<HTMLElement>('#builder-html')!
    const codeStatus = root.querySelector<HTMLElement>('#builder-code-status')!
    const version = ++codeVersion
    script.textContent = sample.code
    html.textContent = built.html
    root.querySelector('#builder-script-panel .code-chrome-filename')!.textContent = sample.filename
    root.querySelector('#builder-script-panel .copy-btn')!.setAttribute('aria-label', `Copy ${sample.filename}`)
    root.querySelector('#builder-code-hint')!.textContent = framework === 'vanilla' ? 'Add the HTML input, then run the TypeScript. ' : 'Use this example in your app. '
    const guide = root.querySelector<HTMLAnchorElement>('#builder-code-guide')!
    guide.href = href(framework === 'vanilla' ? 'quick-start' : 'frameworks')
    guide.textContent = framework === 'vanilla' ? 'Installation guide' : 'Framework setup'
    show('builder-code-formats', framework === 'vanilla')
    if (framework !== 'vanilla') {
      show('builder-script-panel', true)
      show('builder-html-panel', false)
      root.querySelectorAll<HTMLButtonElement>('[data-code-format]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.codeFormat === 'script')))
    }
    codeStatus.hidden = true
    void import('../lib/builder-highlight.ts').then(async ({ highlightBuilderCode }) => {
      const [scriptTokens, htmlTokens] = await Promise.all([highlightBuilderCode(sample.code, sample.lang), highlightBuilderCode(built.html, 'html')])
      if (version !== codeVersion || signal.aborted) return
      paint(script, scriptTokens)
      paint(html, htmlTokens)
    }).catch(() => {
      if (version !== codeVersion || signal.aborted) return
      codeStatus.textContent = 'Syntax highlighting is unavailable. You can still copy the code.'
      codeStatus.hidden = false
    })
  }

  function appendToken() {
    const row = tokenTemplate.cloneNode(true) as HTMLElement
    const suffix = ++tokenId
    row.querySelectorAll<HTMLElement>('[id]').forEach((node) => { node.id = node.id.replace(/-0(?=-|$)/g, `-${suffix}`) })
    row.querySelectorAll<HTMLLabelElement>('label').forEach((node) => { node.htmlFor = node.htmlFor.replace(/-0(?=-|$)/g, `-${suffix}`) })
    row.querySelectorAll<HTMLElement>('[aria-describedby]').forEach((node) => { node.setAttribute('aria-describedby', node.getAttribute('aria-describedby')!.replace(/-0(?=-|$)/g, `-${suffix}`)) })
    tokenList.append(row)
    return row
  }

  function show(id: string, visible: boolean) {
    const node = root.querySelector<HTMLElement>(`#${id}`)!
    node.hidden = !visible
    if (node instanceof HTMLFieldSetElement) node.disabled = !visible
  }

  function values(): BuilderValues {
    const data = new FormData(form)
    const settings = Object.fromEntries(Object.entries(builderDefaults).map(([key, value]) => [key, typeof value === 'boolean' ? data.has(key) : String(data.get(key) ?? '')])) as typeof builderDefaults
    for (const name of ['mask', 'alternateMask'] as const) {
      const extra = String(data.get(`${name}Extra`) ?? '')
      if (extra.trim()) settings[name] += `\n${extra}`
    }
    const tokens = [...tokenList.querySelectorAll('.builder-token')].map((row) => {
      const read = (key: string) => row.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="token-${key}"]`)!.value
      const custom = read('characters') === 'custom'
      const checked = (key: string) => row.querySelector<HTMLInputElement>(`[name="token-${key}"]`)!.checked
      const flags = custom ? `${checked('ignore-case') ? 'i' : ''}${checked('unicode') ? 'u' : ''}${read('flags').trim()}` : ''
      return { key: read('key'), match: custom ? read('match') : read('characters'), flags, transform: read('transform') }
    })
    return { ...settings, tokens }
  }

  function clearError() {
    error.textContent = ''
    form.querySelectorAll<HTMLElement>('.builder-field-error').forEach((node) => { node.hidden = true; node.textContent = '' })
    form.querySelectorAll<HTMLElement>('[aria-invalid="true"]').forEach((node) => {
      node.setAttribute('aria-invalid', 'false')
      const described = node.getAttribute('aria-describedby')?.split(/\s+/).filter((id) => id !== `${node.id}-error`).join(' ')
      if (described) node.setAttribute('aria-describedby', described)
      else node.removeAttribute('aria-describedby')
    })
  }

  function announceError() {
    if (!pendingError) return
    const [, index, part] = pendingError.field.split('.')
    const field = pendingError.field.startsWith('tokens.')
      ? tokenList.children[Number(index)]?.querySelector(`[name="token-${part}"]`)
      : form.elements.namedItem(pendingError.field)
    if (field instanceof HTMLElement) {
      const inline = root.querySelector<HTMLElement>(`#${field.id}-error`)
      if (inline) { inline.textContent = pendingError.message; inline.hidden = false }
      field.setAttribute('aria-invalid', 'true')
      const ids = new Set((field.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean))
      ids.add(`${field.id}-error`)
      field.setAttribute('aria-describedby', [...ids].join(' '))
    }
    if (error.textContent !== pendingError.message) error.textContent = pendingError.message
  }

  function report(value = preview.value, number?: number) {
    valueOutput.textContent = value || '—'
    const numeric = number ?? (current?.kind === 'decimal' && value ? unmaskDecimal(value, current.options) : NaN)
    numberOutput.textContent = value && Number.isFinite(numeric) ? String(numeric) : '—'
  }

  function update(announce = false) {
    const kind = (form.elements.namedItem('kind') as RadioNodeList).value
    show('builder-pattern-settings', kind === 'pattern')
    show('builder-decimal-settings', kind === 'decimal')
    show('builder-pattern-advanced', kind === 'pattern')
    show('builder-dynamic-settings', (form.elements.namedItem('dynamic') as HTMLInputElement).checked)
    show('builder-number-row', kind === 'decimal')
    root.querySelectorAll<HTMLButtonElement>('[data-step-field], [data-clear-number]').forEach((button) => {
      const name = button.dataset.stepField ?? button.dataset.clearNumber!
      const value = (form.elements.namedItem(name) as HTMLInputElement).value
      button.disabled = button.dataset.step === '1' ? Number(value) >= 100 : value === ''
    })
    tokenList.querySelectorAll<HTMLElement>('.builder-token').forEach((row) => {
      row.querySelector<HTMLElement>('.builder-token-custom')!.hidden = row.querySelector<HTMLSelectElement>('[name="token-characters"]')!.value !== 'custom'
    })
    clearError()
    root.querySelectorAll('.copy-feedback').forEach((node) => node.remove())
    try {
      const next = compileBuilder(values())
      const sameKind = current?.kind === next.kind
      const numeric = current?.kind === 'decimal' ? unmaskDecimal(preview.value, current.options) : NaN
      const previous = !current || sameKind ? preview.value : ''
      dispose?.()
      preview.disabled = false
      preview.inputMode = next.kind === 'decimal' ? 'decimal' : 'text'
      preview.value = next.kind === 'pattern'
        ? process(previous, next.mask, next.options)
        : previous && Number.isFinite(numeric) ? formatDecimalValue(numeric, next.options) : ''
      dispose = next.kind === 'pattern'
        ? bind(preview, next.mask, { ...next.options, onChange: (value) => report(value) })
        : bindDecimal(preview, { ...next.options, onChange: report })
      current = next
      report(preview.value, next.kind === 'decimal' && preview.value ? unmaskDecimal(preview.value, next.options) : undefined)
      renderCode(next)
      root.querySelectorAll<HTMLButtonElement>('.copy-btn').forEach((button) => { button.disabled = false })
      pendingError = undefined
      status.textContent = 'Up to date'
      return next
    } catch (cause) {
      pendingError = cause instanceof BuilderError ? cause : new BuilderError(kind === 'decimal' ? 'decimalPlaces' : 'mask', 'Check this setting and try again.')
      preview.disabled = true
      root.querySelectorAll<HTMLButtonElement>('.copy-btn').forEach((button) => { button.disabled = true })
      status.textContent = 'Preview paused — check configuration'
      if (announce) announceError()
    }
  }

  function applyPreset(id: string) {
    const preset = builderPresets.find((item) => item.id === id)
    if (!preset) { update(); return }
    const settings: BuilderValues = { ...builderDefaults, tokens: [], ...preset.settings }
    form.reset()
    filterPresets()
    presetPicker.open = false
    root.querySelector('#builder-setting-status')!.textContent = ''
    for (const [name, value] of Object.entries(settings)) {
      const control = form.elements.namedItem(name)
      if (control instanceof RadioNodeList) control.value = String(value)
      else if (control instanceof HTMLInputElement && typeof value === 'boolean') control.checked = value
      else if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) control.value = String(value)
    }
    for (const name of ['mask', 'alternateMask'] as const) {
      const [first, ...extra] = settings[name].split(/\r?\n/)
      ;(form.elements.namedItem(name) as HTMLInputElement).value = first ?? ''
      ;(form.elements.namedItem(`${name}Extra`) as HTMLTextAreaElement).value = extra.join('\n')
      root.querySelector<HTMLDetailsElement>(`#builder-${name}-alternatives`)!.open = extra.length > 0
    }
    setPreset(preset.id)
    tokenList.replaceChildren()
    for (const token of settings.tokens ?? []) {
      const row = appendToken()
      const control = (name: string) => row.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="token-${name}"]`)!
      control('key').value = token.key
      control('characters').value = !token.flags && [...(control('characters') as HTMLSelectElement).options].some((option) => option.value === token.match) ? token.match : 'custom'
      control('match').value = token.match
      control('flags').value = token.flags.replace(/[iu]/g, '')
      ;(control('ignore-case') as HTMLInputElement).checked = token.flags.includes('i')
      ;(control('unicode') as HTMLInputElement).checked = token.flags.includes('u')
      control('transform').value = token.transform
      row.querySelector<HTMLDetailsElement>('.builder-regex-options')!.open = Boolean(control('flags').value)
    }
    if (!settings.tokens?.length) appendToken()
    root.querySelector<HTMLDetailsElement>('.builder-advanced')!.open = Boolean(settings.tokens?.length || settings.dynamic || settings.onChange || settings.autocomplete !== 'off' || settings.autocorrect !== 'off' || settings.autocapitalize !== 'off' || settings.spellcheck)
    root.querySelector<HTMLDetailsElement>('#builder-pattern-settings .builder-behavior')!.open = !settings.segmented || !settings.eager
    root.querySelector<HTMLDetailsElement>('#builder-decimal-settings .builder-behavior')!.open = !settings.grouping || settings.allowNegative || settings.allowDecimalPush || settings.separator !== ',' || settings.decimalSeparator !== '.'
    dispose?.()
    dispose = undefined
    current = undefined
    preview.value = ''
    const result = update()
    if (result) {
      preview.value = result.kind === 'pattern' ? process(preset.sample, result.mask, result.options) : formatDecimalValue(Number(preset.sample), result.options)
      report()
    }
  }

  function setPreset(id: string) {
    const preset = builderPresets.find((item) => item.id === id)
    root.querySelector('#builder-preset-name')!.textContent = preset?.label ?? 'Custom configuration'
    root.querySelector('#builder-preset-sample')!.textContent = preset?.formatted ?? 'Your settings, your mask'
    const description = root.querySelector<HTMLElement>('#builder-preset-description')!
    description.textContent = preset?.description ?? ''
    description.hidden = !preset?.description
    root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.preset === id)))
  }

  function filterPresets() {
    const query = presetSearch.value.trim().toLowerCase()
    const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-preset]')]
    buttons.forEach((button) => { button.hidden = !button.dataset.search!.includes(query) })
    root.querySelectorAll<HTMLElement>('.builder-preset-group').forEach((group) => {
      group.hidden = !group.querySelector('button:not([hidden])')
    })
    show('builder-preset-empty', !buttons.some((button) => !button.hidden))
  }

  frameworkSelect.addEventListener('change', () => { if (current && !pendingError) renderCode(current) }, { signal })
  const markCustom = () => setPreset('custom')
  presetSearch.addEventListener('input', filterPresets, { signal })
  presetPicker.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      presetPicker.open = false
      presetPicker.querySelector('summary')?.focus()
    }
  }, { signal })
  form.addEventListener('input', (event) => {
    const target = event.target
    if (target === presetSearch) return
    if (target instanceof HTMLSelectElement || target instanceof HTMLInputElement && ['checkbox', 'radio'].includes(target.type)) return
    markCustom()
    update()
  }, { signal })
  form.addEventListener('change', (event) => { if (event.target !== presetSearch) { markCustom(); update(true) } }, { signal })
  form.addEventListener('focusout', announceError, { signal })
  form.addEventListener('submit', (event) => { event.preventDefault(); update(true) }, { signal })
  root.addEventListener('click', (event) => {
    const target = event.target as Element
    const presetButton = target.closest<HTMLButtonElement>('[data-preset]')
    const stepButton = target.closest<HTMLButtonElement>('[data-step-field], [data-clear-number]')
    if (presetButton) {
      applyPreset(presetButton.dataset.preset!)
      presetPicker.querySelector('summary')?.focus()
    } else if (stepButton) {
      const name = stepButton.dataset.stepField ?? stepButton.dataset.clearNumber!
      const input = form.elements.namedItem(name) as HTMLInputElement
      input.value = stepButton.dataset.clearNumber ? '' : stepBuilderNumber(input.value, Number(stepButton.dataset.step), Number(input.min))
      markCustom()
      update(true)
      root.querySelector('#builder-setting-status')!.textContent = `${input.labels?.[0]?.textContent}: ${input.value || 'no limit'}`
    } else if (target.closest('#builder-add-token')) {
      markCustom()
      const row = appendToken()
      row.querySelector('input')?.focus()
    } else if (target.closest('[data-remove-token]')) {
      markCustom()
      target.closest('.builder-token')?.remove()
      update(true)
    } else if (target.closest('#builder-reset')) {
      applyPreset('phone')
    } else if (target.closest('#builder-clear')) {
      preview.value = ''
      report()
      preview.focus()
    } else {
      const viewButton = target.closest<HTMLButtonElement>('button[data-mobile-view]')
      if (viewButton) {
        root.dataset.mobileView = viewButton.dataset.mobileView
        root.querySelectorAll<HTMLButtonElement>('button[data-mobile-view]').forEach((button) => button.setAttribute('aria-pressed', String(button === viewButton)))
        root.querySelector('.builder-mobile-switch')?.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
      const formatButton = target.closest<HTMLButtonElement>('[data-code-format]')
      if (formatButton) {
        const format = formatButton.dataset.codeFormat
        root.querySelectorAll<HTMLButtonElement>('[data-code-format]').forEach((button) => button.setAttribute('aria-pressed', String(button === formatButton)))
        root.querySelector<HTMLElement>('#builder-script-panel')!.hidden = format !== 'script'
        root.querySelector<HTMLElement>('#builder-html-panel')!.hidden = format !== 'html'
      }
    }
  }, { signal })
  if (!restoreState()) update()
  // Read DOM controls directly: FormData omits inactive fieldsets and unchecked inputs.
  root.addEventListener('input', saveState, { signal })
  root.addEventListener('change', saveState, { signal })
  root.addEventListener('click', saveState, { signal })
  root.addEventListener('toggle', saveState, { signal, capture: true })
  window.addEventListener('pagehide', saveState, { signal })
  return () => { saveState(); controller.abort(); dispose?.() }
}
