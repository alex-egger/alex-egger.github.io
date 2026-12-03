<script module>
	export const metadata = {
		title: 'A tool that can ask, but not yet say yes',
		description:
			'refinery can ask before it runs a shell command. It cannot be told yes yet, so it refuses every command. Why that is the right state to ship in, and the decision it is waiting on.',
		date: '2026-12-03'
	};
</script>

A coding agent that runs shell commands needs two things from the person at the keyboard: a way
to be asked, and a way to answer. My harness, refinery, has the first. It does not have the
second yet, so its shell tool refuses every command it is given.

## Two halves

The request half is wired. When the model calls `shell`, the harness raises a request with the
command, the working directory, and a timeout, keyed to the session that asked. The grant half
is written and tested: something can subscribe to those requests, list the ones waiting, and
resolve each one as approved or denied. Nothing in the terminal UI calls it yet. Until
something does, a request is refused, and a cancelled request is refused too.

## Why ship it that way

Because the other order is worse. A tool that cannot be approved is a tool that does not work,
which is annoying. A tool that cannot be refused is a tool that deletes the wrong directory
because the model misread a path, which is a different kind of problem.

So the README calls it a fail-closed approval broker and not an approval flow. The code is in
the state it should be in if I got distracted for a month: it asks, nobody answers, and nothing
runs.

## The decision it waits on

Before the prompt can be built, one question needs an answer: what is a yes worth?

- **One command.** The safest, and the one people stop reading. By the tenth prompt in a
  session, yes is a reflex.
- **One session.** A `/trust` grants a scope until the session ends. Less clicking, and it
  needs to stay visible the whole time and be revocable in one step.
- **One profile.** Grant a class of commands up front. Simple, and coarse: `cargo` is fine
  until the day it isn't.

## What I am building

The session scope, with two conditions. Every grant prints a line into the transcript, so
"who allowed this" has an answer you can point at. And revoking takes effect at once, including
for requests already waiting, which the broker already does when a session ends.

Everything outside the scope stays one-shot.

## For anyone wiring a tool to a model

Decide what a yes is worth before you build the prompt. Make refusal the state the code is in
when you get distracted. And make every grant leave a line somewhere a person will read later.
