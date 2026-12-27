---
title: "Finding Flow Again in the Era of Agentic Development"
date: "2026-11-09"
description: "Finding deep focus and keeping a connection to the craft of programming in the era of agentic development."
draft: true
---

<!--
EDITORIAL CALLOUT: Structure to revisit when resuming this draft

The draft currently mixes three competing directions: a personal essay about
losing flow, a defence of software engineering, and a better agent workflow.
Use this question as the spine:

"I don't miss typing every line. I miss the connection between my decisions
and the result. How can agentic development preserve that connection?"

Suggested structure:
1. What stopped feeling good? Open with the personal experience and delegation
   spectrum. Distinguish generating more code from enjoying the work.
2. Is the missing ingredient control? Connect ownership, professional identity,
   steering difficulty, and DevX research. Treat control as a working hypothesis,
   not an established explanation for everyone's experience.
3. What should we delegate, and what should we keep? Delegate execution without
   surrendering intent, architectural judgment, or verification. Use the
   "engineering isn't dead" argument as support, not a separate manifesto.
4. What would a flow-preserving workflow look like? Small scopes, explicit
   intent, fast feedback, inspectable changes, and deliberate verification.
   Explain which earlier problem each addresses. Put the commands and the
   specification / implementation / refinement loop here.
5. What am I going to try? Finish with a personal experiment rather than a
   universal prescription: what changes, and what would make it feel better?

Move out or reduce: the full AI-limitations taxonomy, four engineering levers,
education and junior/senior career arguments, and catalogue of harnesses.
Keep only what explains this workflow; save the rest for another post.

Keep the central tension: less micromanagement, but more control. What kind of
control matters: choosing every implementation detail, or setting boundaries
and being able to understand and redirect the result?

This is a revision note, not article copy. Do not automatically rewrite the
draft or present its research claims as verified.
-->

<aside class="flow-topic-key" aria-label="Topic colour key">
  <strong>Topic key</strong>
  <mark class="flow-topic" data-topic="flow">Flow and ownership</mark>
  <mark class="flow-topic" data-topic="engineering">Engineering responsibility</mark>
  <mark class="flow-topic" data-topic="limits">AI limitations</mark>
  <mark class="flow-topic" data-topic="practice">Practical workflow</mark>
</aside>

It's been a year now since I completely lost faith in programming. It doesn't bring me any joy anymore. I used to combine work and personal enjoyment, but the industry seems to have moved towards complete vibe coding or, God forbid, so-called software factories.

I've been thinking: is there any prospect of bringing back the flow? That flow state that brought all of us enjoyment, while also taking advantage of agentic AI and AI-assisted programming.

You know, there seems to be a weird correlation: <mark class="flow-topic" data-topic="flow" title="Flow and ownership">the more you lose control of the outcome, the less satisfying it seems</mark>.

Copy-paste ---- Code completion ---- Local changes (file-scoped) ---- System-wide changes and architecture

The further you go to the right, <mark class="flow-topic" data-topic="flow" title="Flow and ownership">the more ownership you lose</mark>.

To find enjoyment again, we should design around the conditions for human flow.

I've seen people claiming that software engineering is dead. It turns out research begs to differ: it's never been more important.

To have an actual conversation about this, we must distinguish business use from casual use. Vibe coding belongs to the casual category (see "Why Software Engineering Is Indispensable in the Age of Coding Agents" by Alfonso Fuggetta).

We're seeing traditional software engineering practices, such as <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">specification and verification</mark>, rise to new heights. They've never been MORE important than they are now.

- GitHub Copilot gives you the engine, the model provider gives you the fuel, and you are still the driver. You can also customise the car. Your experience dictates how much slop is in there; your driving style makes your code yours.

Still from the paper: <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">professionals plan, validate output, and retain architectural control</mark>, treating agents as executors.

Unlike traditional engineering, software engineering has never converged towards a finished artifact. It never settles; it evolves.

There is a delta between...

Three things:

- <mark class="flow-topic" data-topic="limits" title="AI limitations">Probabilistic generation</mark>: you let the quality of your software rely on a stochastic process. It might be good today, or this morning, but not in the afternoon. Open-weight models and local AI help in that regard, but they don't solve the stochasticity entirely.
- <mark class="flow-topic" data-topic="limits" title="AI limitations">Agnosticism: a model is domain-agnostic</mark>. Safety-critical systems are built with entirely different coding styles than a throwaway frontend. For the latter, it could lead to overly verbose and defensive code; for the former, it could lead to code that doesn't do the job well.
- <mark class="flow-topic" data-topic="limits" title="AI limitations">Semantic statelessness</mark>: this one is partially solved by maintaining memory across sessions or even across projects.

To fill those gaps, there are four levers:

- <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">Methodological knowledge</mark>: an engineer's experience and decades of practice cannot be erased by a model. At best, you can encode them for use, which I wholeheartedly recommend.
- <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">Domain knowledge</mark>: expertise in a domain, what is best for the field, past mistakes, and such.
- <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">Design choices</mark>: tradeoffs and architectural structures.
- <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">Process choices</mark>: how the work is organised. Everything should be captured in accessible artifacts. Historically, this is not new, but agentic AI has made it tremendously easy. You don't need to write functional and non-functional requirements by hand and maintain a document or Confluence pages about the project. It can all be there, updated and versioned by your agent.

Agentic AI has finally allowed us to achieve peak software engineering and make it something other than a delusion. Who wants, on top of coding, to write extensive documentation and Confluence pages and do code handovers?

What I think is missing, though, is GOOD code AND GOOD codebases. People have fallen for the slop and the idea that "code doesn't matter anymore". This is not true. It absolutely still does, and my goal is to create an agentic system that <mark class="flow-topic" data-topic="practice" title="Practical workflow">reduces the delta between what's in your head and what it generates</mark>.

The vacuum is filled through two mechanisms, constitutive and operational: the software engineer provides the artifacts.

The AI, in turn, helps the software engineer close a gap that's always existed:

- Formal requirements, architectural documentation, and system testing.

The software engineer's role now shifts towards methodological responsibilities (providing agents with a sound software engineering structure), mediating responsibilities (inputting organisation-specific knowledge and structuring it), and custodial responsibilities (owning the design and process choices).

The conclusion from the paper is that we should reframe the question: not ask whether AI will replace software engineers, but what structured knowledge AI needs to fill the gap and produce correct software that is trustworthy, built to last and expand, and, basically, high-quality.

We should redirect investment towards specifications, domain elicitation, architectural governance, and process discipline, and...

We should also re-evaluate the field. <mark class="flow-topic" data-topic="engineering" title="Engineering responsibility">AI fluency should not replace a good education</mark>. You still need to know what an API is and what auth is. Learn it from the ground up so you know what decisions and tradeoffs exist.

There is a really interesting paper called "Role and Identity Work of Software Engineering Professionals in the Generative AI Era".

That's the paper where it sort of clicked for me. I realised that a lot of the <mark class="flow-topic" data-topic="flow" title="Flow and ownership">loss of identity and burnout</mark> stems from how software engineers see themselves.

We also see sentiment differ based on sub-roles. Software engineering can be broken down into more specialised roles: developers, testers, and architects, just to mention a few. Then, adjacent to those, you have product managers, managers, and such.

In the paper, they talk about lack of control being one of the main reasons for not using AI. In my opinion, it is also a reason for burnout and a lack of happiness in the field for some programmers at the moment.

Another paper, called "The Impact of AI Coding Assistants on Software Engineering: A Longitudinal Study", highlights something interesting: there seems to be an increase in productivity and a decrease in DevX.

A major finding in the paper is that common issues with AI coding assistants include developers finding it difficult to steer the tools towards the desired output and outputs not always being correct. I argue that the latter is less and less the case, but there is indeed a gap between what developers have in mind and what the output is.

According to the paper, a harness that would bring back good DevX would have to address the following:

- <mark class="flow-topic" data-topic="flow" title="Flow and ownership">Feedback loops</mark>: the speed at which developers receive information about their work.
- <mark class="flow-topic" data-topic="flow" title="Flow and ownership">Cognitive load</mark>: the mental effort required to complete tasks.
- <mark class="flow-topic" data-topic="flow" title="Flow and ownership">Flow state</mark>: the state of full immersion and enjoyment.

Another interesting fact is that studies show that DevX does not translate into productivity gains.

In my quest, I've identified a few harnesses or sets of skills that seem to be going in that direction, although they are too broad. This creates a sense of lack of control, leading to worse DevX.

Spec-driven development

Matt Pocock (`/grill-me`)

Harness engineering

Loops and graphs

gstack and pstack

Solving the feedback loop:

- <mark class="flow-topic" data-topic="practice" title="Practical workflow">Use fast models</mark> (optimise for the fastest model).
- <mark class="flow-topic" data-topic="practice" title="Practical workflow">Reduce the scope of work</mark> and avoid blowouts.

Solving the gap between what you had in mind and what the agent outputs:

- <mark class="flow-topic" data-topic="practice" title="Practical workflow">Spec-driven development</mark>, or at least some flavour of it.
- <mark class="flow-topic" data-topic="practice" title="Practical workflow">Micromanagement (scope by scope)</mark>.

Work with commands such as:

`/scope`, `/research`, `/qq`, `/makeitwork`, `/makeitright`, `/makeitfast`, `/goal`, `/spec`, `/infuse`

This can be seen as a graph:

<mark class="flow-topic" data-topic="practice" title="Practical workflow">Specification phase --> Implementation phase (make it work; can circle back to the specification phase) --> Make it right --> Make it fast</mark>

https://www.youtube.com/watch?v=qCheZDyFX2U

Testing:

Linters, mock services (local-first), unit tests, integration tests, performance tests, and security tests.

https://architecture.md/

Strangely, we see that the more disconnected someone is from programming, the more inclined they are to fall for the delusion that coding is dead.

Principal engineers, architects, and people in senior roles tend to do less coding and more high-level thinking. The choices they make, though, have a much greater effect on the overall performance of the system. Junior roles focus more on...

<style>
  .flow-topic {
    background: var(--topic-bg);
    color: var(--topic-fg);
    padding: 0.08em 0.15em;
    border-radius: 0.15em;
    font-weight: 600;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
  .flow-topic[data-topic="flow"] { --topic-bg: #173b30; --topic-fg: #d7f4e7; }
  .flow-topic[data-topic="engineering"] { --topic-bg: #1d304b; --topic-fg: #d8e7fc; }
  .flow-topic[data-topic="limits"] { --topic-bg: #463619; --topic-fg: #ffedc5; }
  .flow-topic[data-topic="practice"] { --topic-bg: #382745; --topic-fg: #f0defd; }
  [data-theme="light"] .flow-topic[data-topic="flow"] { --topic-bg: #d6efe4; --topic-fg: #123c2d; }
  [data-theme="light"] .flow-topic[data-topic="engineering"] { --topic-bg: #dce8f8; --topic-fg: #17365b; }
  [data-theme="light"] .flow-topic[data-topic="limits"] { --topic-bg: #f6e5bc; --topic-fg: #503608; }
  [data-theme="light"] .flow-topic[data-topic="practice"] { --topic-bg: #eae0f5; --topic-fg: #442c60; }
  .flow-topic-key {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.5rem 0.75rem;
    margin-bottom: 2rem;
    font-size: 0.8rem;
  }
  @media (forced-colors: active) {
    .flow-topic { background: Mark; color: MarkText; }
  }
</style>
