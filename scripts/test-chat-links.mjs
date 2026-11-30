import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const source = await readFile(new URL('../src/app/chat/MessageMarkdown.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const sandbox = {
  exports: {},
  require(name) {
    if (name === 'react') return React;
    if (name === 'react/jsx-runtime') return jsxRuntime;
    if (name === 'react-markdown') return ReactMarkdown;
    if (name === 'remark-gfm') return remarkGfm;
    throw new Error(`Unexpected import: ${name}`);
  },
};
vm.runInNewContext(compiled, sandbox);
const MessageMarkdown = sandbox.exports.default;
const render = (text, interactive = true) => renderToStaticMarkup(React.createElement(MessageMarkdown, { text, interactive }));

const whatsapp = 'https://wa.me/5519981135074';
const linkedin = 'https://www.linkedin.com/in/tone-revetler-506163188/';
for (const [label, url] of [['WhatsApp', whatsapp], ['LinkedIn', linkedin], ['Currículo', 'https://www.tonerevetler.com.br/curriculo-tone-revetler.pdf']]) {
  const html = render(`[${label}](${url})`);
  assert.ok(html.includes(`>${label}</span>`));
  assert.ok(html.includes(`>${url}</a>`), 'Visible link text must be its full destination');
  assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
  assert.ok(!html.includes(`>${label}</a>`), 'Label must not hide the address');
  const typing = render(`[${label}](${url})`, false);
  assert.ok(!typing.includes('<a '));
  assert.ok(typing.includes(url));
}
assert.ok(render(`[**WhatsApp**](${whatsapp})`).includes(`>${whatsapp}</a>`));
const bare = render(`WhatsApp\n${whatsapp}\n\nLinkedIn\n${linkedin}`);
assert.ok(bare.includes('whitespace-pre-line'));
assert.ok(bare.includes(`>${whatsapp}</a>`));
assert.ok(bare.includes(`>${linkedin}</a>`));
assert.equal((bare.match(/https:\/\/wa\.me/g) || []).length, 2, 'One href and one visible address');
const email = render('[E-mail](mailto:mirandatone@outlook.com)');
assert.ok(email.includes('href="mailto:mirandatone@outlook.com"'));
assert.ok(email.includes('>mirandatone@outlook.com</a>'));
assert.ok(!email.includes('target="_blank"'));
assert.ok(render('mirandatone@outlook.com').includes('>mirandatone@outlook.com</a>'));
assert.ok(!render('[ruim](javascript:alert%281%29)').includes('href="javascript:'));
assert.ok(render(`[${whatsapp}](${whatsapp})`).includes(`>${whatsapp}</a>`));
assert.ok(render('[WhatsApp](https://wa.me/5519', false).includes('WhatsApp'));
for (const file of ['ChatForm.tsx', 'TypingMessage.tsx']) {
  const component = await readFile(new URL(`../src/app/chat/${file}`, import.meta.url), 'utf8');
  assert.ok(component.includes('<MessageMarkdown'));
  assert.ok(!component.includes('<ReactMarkdown'));
}
console.log('Chat link rendering passed: full URLs, labels, email, safe destinations, line breaks and noninteractive typing.');
