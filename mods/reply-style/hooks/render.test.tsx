import { expect, test } from 'claude-code/testing'

test('a full reply draws its styled blocks on the desktop', async $ => {
  const ui = await $.ui.mount({
    plugin: 'reply-style',
    surface: 'desktop',
    component: 'AssistantMessage',
    props: { text: '**Verdict:** Ship it.\n\n**Findings**\nAll good.\n\n---\n\n**Action needed:** Run it.', isFirstOfReply: true },
  })
  expect(await ui.find({ type: 'Text', text: /VERDICT/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Findings/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /ACTION NEEDED/ })).toBeDefined()
})

test('the terminal is left alone', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine reply</Text>
  })
  const ui = await $.ui.mount({
    plugin: 'reply-style',
    surface: 'terminal',
    component: 'AssistantMessage',
    props: { text: '**Verdict:** x', isFirstOfReply: true },
  })
  expect(await ui.find({ type: 'Text', text: /VERDICT/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /engine reply/ })).toBeDefined()
})

test('a decision gets its own verdict box', async $ => {
  const ui = await $.ui.mount({
    plugin: 'reply-style',
    surface: 'desktop',
    component: 'AssistantMessage',
    props: { text: '**Decision:** Pick one.', isFirstOfReply: true },
  })
  expect(await ui.find({ type: 'Text', text: /DECISION/ })).toBeDefined()
})

test('plain reply prose draws in the soft reply color', async $ => {
  const ui = await $.ui.mount({
    plugin: 'reply-style',
    surface: 'desktop',
    component: 'AssistantMessage',
    props: { text: 'Plain answer with `code`.\n\n- one\n- two', isFirstOfReply: true },
  })
  expect((await ui.find({ type: 'Text', text: /Plain answer/ }))?.props.color).toBe('#D6D4CC')
  expect((await ui.find({ type: 'Text', text: /^two$/ }))?.props.color).toBe('#D6D4CC')
})

test('a paragraph with an https link stays soft and keeps the link', async $ => {
  const ui = await $.ui.mount({
    plugin: 'reply-style',
    surface: 'desktop',
    component: 'AssistantMessage',
    props: { text: 'Merged in [the PR](https://github.com/a/b/pull/1) today.', isFirstOfReply: true },
  })
  expect((await ui.find({ type: 'Text', text: /Merged in/ }))?.props.color).toBe('#D6D4CC')
  expect((await ui.find({ type: 'Link' }))?.props.href).toBe('https://github.com/a/b/pull/1')
})

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('the session start sets the prompt bubble as a theme style', async ($, on) => {
  let style: unknown
  on('theme.set', (_, e) => {
    style = e.style
    return { value: { isDrawn: true, requestId: 't1' } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start(START)
  expect(style).toEqual({
    UserMessage: { backgroundColor: '#2F4A2C', color: '#E6E4DC', fontWeight: 'medium', radius: 14, paddingX: 16, paddingY: 10 },
  })
})

test('a build that refuses the style still starts', async ($, on) => {
  on('theme.set', () => {
    throw new Error('style is not supported')
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  expect(await $.session.start(START)).toEqual({ cwd: '/' })
})

test('a prompt keeps the desktop app\'s own row', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine row</Text>
  })
  for (const text of ['hello', '', '@"/Users/me/a b.pdf"\nlook at it']) {
    const ui = await $.ui.mount({
      plugin: 'reply-style',
      surface: 'desktop',
      component: 'UserMessage',
      props: { text, origin: { kind: 'sdk' }, isExpanded: true },
    })
    expect(await ui.find({ type: 'Text', text: /engine row/ })).toBeDefined()
    await ui.unmount()
  }
})
