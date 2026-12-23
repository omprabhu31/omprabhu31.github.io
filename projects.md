---
layout: page
title: Projects
permalink: /projects/
hide: true
---

Some things I've built with AI and data. If you're here for the games, those are on my [gamedev projects](/gamedev/projects/) page.

<h2>Hades agent</h2>
<p class="project-meta">In progress | Started Nov 2026</p>

[Hades](https://www.supergiantgames.com/games/hades/) is a video game where you fight your way out of the Greek underworld, one room at a time. I'm building an agent that plays it on its own. It uses the keyboard and mouse, and only gets information that a human player could see on screen.

This is much harder than it sounds, because **no two attempts are the same**. The rooms, enemies, power-ups and shop items are random every time, and so are some of the bosses. The agent can't memorise a winning route. It has to deal with whatever it finds.

So far, it has beaten the bosses of the first two areas and reached the boss of the third. The goal is to beat Hades himself at the very end, without the game's easier "God Mode".

For now, it plays by a set of written rules. I'm also working on getting it to learn from experience, but that hasn't clearly beaten the rules yet.

**Made with:** Python, PyTorch and Lua

**Read the story:** [There is no escape (so I asked some AI agents to try)](https://darthdumpy.substack.com/p/there-is-no-escape-so-i-asked-some), on my Substack

**See more:** [Code and latest progress on GitHub](https://github.com/omprabhu31/hades-agent)

<h2>Elliot</h2>
<p class="project-meta">HackTheBurgh, 2nd place in the Wordsmith.AI track | Nov 2026</p>

When medical treatment goes wrong, getting help takes a lot of legwork. You have to find out who to complain to, whether you can get legal aid and which lawyers to ask. Elliot does that legwork for you.

You tell it what happened in your own words. A crew of five AI agents then searches the web for you, several at a time:

* **Elliot** leads the crew: it makes the plan and hands out the work
* **Nell** goes through the official legal aid checker
* **Robin** finds law firms and checks each one on its own website
* **Iona** looks up the medical guideline for your injury
* **Kit** fills in each firm's enquiry form, then stops before pressing Send

You always get the final say, so nothing is sent without your OK. The steps that deal with your health, money or identity use an AI model that runs on your own computer.

My team built it in 24 hours. In one recorded run with a made-up patient, it went from her story to three filled-in enquiry forms in 3 minutes and 14 seconds, using 26 websites along the way.

<figure class="project-figure">
<img src="/assets/img/elliot-recorded-run.png" width="1110" height="345" alt="Elliot's timeline of a 3 minute 14 second run, with a row of coloured bars for each of the five agents">
<figcaption>That run from start to finish. The bars show when each agent was busy.</figcaption>
</figure>

**Made with:** TypeScript, Next.js, Playwright, OpenAI models and Qwen3

**See more:** [Code and screenshots on GitHub](https://github.com/TarunTomar122/hacktheburgh-agent)

<h2>Teaching a car to drive itself</h2>
<p class="project-meta">Master’s thesis, IIT Bombay | Jul 2023 - Jun 2024</p>

For my thesis, I worked on getting a simulated car to follow a road and steer around anything in its way. My advisor was Prof. Avinash Bhardwaj. I did it in two stages:

* **Planning ahead.** I started with simple 2D simulations. The car works out where it will be over the next few moments, picks the best way to steer, then does it all again a moment later. It followed its planned path with up to 98.72% accuracy. This is called model predictive control.
* **Learning by trial and error.** I later moved to a 3D world, using a driving simulator called CARLA. Here, the car had to learn which routes were "permissible", meaning the ones it was allowed to take. It watched the road through a camera and earned rewards for driving well. Over 1,000 rounds of practice on a racetrack, its best lane-keeping rate was 92.47%.

<figure class="project-figure project-figure--small">
<img src="/assets/img/thesis-obstacle-avoidance.png" width="512" height="407" alt="Bird's-eye view of a winding track, with a yellow car steering around a blue square">
<figcaption>Planning ahead in action. The yellow car steers around the blue obstacles. The orange lines show the safe space, worked out a short way ahead as it drives.</figcaption>
</figure>

**Made with:** Python, MATLAB and Simulink, CARLA and OpenCV

**See more:** [Code and report for the planning part on GitHub](https://github.com/omprabhu31/mpc_self_driving_cars). The simulation in the picture builds on [Multi-Purpose-MPC](https://github.com/matssteinweg/Multi-Purpose-MPC), an open project by another developer.
