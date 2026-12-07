<script module>
	export const metadata = {
		title: 'What a yes is worth',
		description:
			'Every tool in refinery, my coding agent, waits for an answer before it runs. How the prompt works, what one yes is allowed to cover, and why a refusal is the default.',
		date: '2026-12-04'
	};
</script>

A coding agent that runs tools on your machine needs two things from you: a way to be asked, and a
way to answer. The first version of the shell tool in refinery, my coding agent, had only the first.
It could raise a request before running a command, nothing in the terminal could answer it, and so
it refused every command it was given.

That was the right place to start, and it set the order for everything after.

## Refusal comes first

The broker went in before the prompt did, and it fails closed. A request that nobody answers is
refused after ten minutes. A cancelled turn refuses the request that was waiting in it. If I had
left the project at that point, the code would have stayed where it asks, nobody answers, and
nothing runs.

The other order has a worse failure. A tool that cannot be approved is a tool that does not work,
which is annoying. A tool that cannot be refused is a tool that deletes the wrong directory because
the model misread a path.

## What a yes is worth

Before building the prompt, one question needed an answer: when you say yes, what have you said yes
to?

- **One command.** The safest, and the one people stop reading. By the tenth prompt in a session,
  yes is a reflex.
- **One session.** A grant holds until the session ends. Less clicking, and it has to stay visible
  the whole time and be revocable in one step.
- **One profile.** A class of commands allowed up front. Simple, and coarse: `cargo` is fine until
  the day it isn't.

All three are in now, each with a limit on it:

- `y` allows the call in front of you, once.
- `a` allows that tool for the rest of the run. It does nothing for `shell`, because a command is
  arbitrary.
- `/permissions` answers up front for one tool or a whole class: `allow reads`, `block delete_file`,
  `ask grep`. The command lists what is holding, and `reset` takes it all back.

Nothing is written to disk. An answer lasts as long as the session, and the next one asks again. The
model is told when you refused, and not to call the tool again unless you ask for it.

## Every tool, not only the shell

Shell was the obvious one to start with: it runs anything. But a write to the wrong path costs as
much as a bad command, so the gate moved to every tool: reads, writes, builds, subagents, fetches.
A prompt is made of the call's own arguments, so a delegation shows each task it would start before
it starts any of them.

## A letter is not an answer

A prompt that comes up while you are typing is a hazard: your next letter lands on it. An answer key
counts only when no other key arrived in the 400 ms before it. Letters typed through a prompt are
dropped, and the call keeps waiting for a key that stands alone.

## What it does not cover

The gate rides on the session you are talking to. A subagent's own calls run under the launch you
approved when it was delegated, inside its worktree and its tool policy. That is the first gap on
the list.

## For anyone wiring a tool to a model

Decide what a yes is worth before you build the prompt. Make refusal the state the code is in when
you get distracted. Make every answer visible where the work happens, and revocable in one step.
