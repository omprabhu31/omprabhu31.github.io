---
layout: page
title: Projects
permalink: /projects/
hide: true
---

Some things I've built with AI and data. If you're here for the games, those are on my [gamedev projects](/gamedev/projects/) page.

If you want to give me more tokens to do more cool shit, then [contact me here](/contact/) :)

<h2 id="hades-agent">Hades agent</h2>
<p class="project-meta">In progress | Started Nov 2026</p>

[Hades](https://www.supergiantgames.com/games/hades/) is a roguelike video game where you fight your way out of the Greek underworld, one room at a time. I'm training an agent to play it on its own, using the keyboard and mouse and only what a human player could see on screen.

No two attempts are the same, hence the agent cannot memorise a winning route. The rooms, enemies, power-ups, shop items and even some of the bosses are random every time.

So far, it has beaten the bosses of the first two areas and reached the third. The goal is to beat Hades himself in the final region. For now it follows written rules, but I'm also working on a reinforcement learning agent.

**Made with:** Python, PyTorch and Lua

**Read the story on Substack:** [There is no escape (so I asked some AI agents to try)](https://darthdumpy.substack.com/p/there-is-no-escape-so-i-asked-some)

**See more:** [Code and latest progress on GitHub](https://github.com/omprabhu31/hades-agent)

<h2 id="elliot">Elliot</h2>
<p class="project-meta">HackTheBurgh, 2nd place in the Wordsmith.AI track | Nov 2026</p>

When medical treatment goes wrong, it takes a lot of legwork to find out who to complain to, whether you can get legal aid and which lawyers to ask. Elliot does that legwork for you. You tell it what happened in your own words, and a crew of AI agents checks your legal aid options, finds law firms, looks up the medical guideline for your injury and fills in the firms' enquiry forms.

Nothing is sent without your OK, and the steps that deal with your health, money or identity use a local AI model that runs on your own computer.

My team built it in 24 hours. In one recorded run with a made-up patient, it went from their story to three filled-in forms in 3 minutes and 14 seconds, using 26 websites along the way.

<figure class="project-figure">
<img src="/assets/img/elliot-recorded-run.png" width="1110" height="345" alt="Elliot's timeline of a 3 minute 14 second run, with a row of coloured bars for each of the five agents">
<figcaption>That run from start to finish. The bars show when each agent was busy.</figcaption>
</figure>

**Made with:** TypeScript, Next.js, Playwright, OpenAI models and Qwen3

**See more:** [Code and screenshots on GitHub](https://github.com/TarunTomar122/hacktheburgh-agent)

<h2 id="plip">Plip</h2>
<p class="project-meta">Desktop pet for Claude Code | Nov 2026</p>

Plip is a tiny pixel-art water droplet that keeps you company while you work with [Claude Code](https://claude.com/product/claude-code), an AI coding assistant. It splashes about while Claude works, cheers when a task is done, gets a little rain cloud when something goes wrong and loves being petted.

On a Mac, Plip can also float on top of all your windows. You can chat with Claude by hovering over it, and if you play something in Apple Music, it dances 🕺

<figure class="project-figure">
<picture>
<source srcset="/assets/img/plip-moods.png" media="(prefers-reduced-motion: reduce)">
<img src="/assets/img/plip-moods.gif" width="1104" height="644" loading="lazy" alt="Eight animated drawings of Plip, a blue water droplet with a face: idle, working, happy, sad, sleepy, loved, dancing and breakdancing">
</picture>
<figcaption>Plip’s six moods, plus two of its dances.</figcaption>
</figure>

**Made with:** TypeScript and Swift

**See more:** [Code and install steps on GitHub](https://github.com/omprabhu31/plip-pet)

<h2 id="path-planning">Path planning for self-driving cars</h2>
<p class="project-meta">Master’s thesis, IIT Bombay | Jul 2023 - Jun 2024</p>

For my thesis, I worked on getting a simulated car to follow a road and steer around anything in its way. My advisor was Prof. Avinash Bhardwaj. I did it in two stages:

* **Planning ahead.** In simple 2D simulations, the car plans its next few actions, takes the first one, then does it all again. This is called model predictive control, and it followed the planned path with up to 98.72% accuracy.
* **Learning by trial and error.** I later moved to CARLA, a 3D driving simulator. Here, the car watched the road through a camera and learned "permissible" routes by earning rewards for driving well. Its best lane-keeping rate was 92.47%, over 1,000 rounds on a racetrack.

<figure class="project-figure project-figure--small">
<picture>
<source srcset="/assets/img/thesis-obstacle-avoidance.png" media="(prefers-reduced-motion: reduce)">
<img src="/assets/img/thesis-obstacle-avoidance.gif" width="1024" height="814" loading="lazy" alt="Bird's-eye view of a winding track, with a yellow car driving a lap and steering around blue squares">
</picture>
<figcaption>Planning ahead in action. The yellow car steers around the blue obstacles, and the red dots show its plan. The orange lines show the safe space, worked out a short way ahead as it drives.</figcaption>
</figure>

**Made with:** Python, MATLAB and Simulink, CARLA and OpenCV

**See more:** [Code and report for the planning part on GitHub](https://github.com/omprabhu31/mpc_self_driving_cars). The simulation in the picture is an early implementation that builds on [Multi-Purpose-MPC](https://github.com/matssteinweg/Multi-Purpose-MPC), an open project by another developer.
