# opencode-constellations
Proof of concept for higher level project management in OpenCode's main sidebar

Credit goes to https://github.com/quietwell/opencode-ui-tweaks for the base code, and to Claudius for a superb collab.

Tested on OpenCode v2.5.1.0

# Motivation: 

High level Project Management is an important part of keeping cognitive load down when a dev has many projects running. Flat lists for projects and sessions drive up that cognitive load when looking for a project or session, but also the current lists don't show what projects are related to each other.

When a dev is working on a similar themed project there is no way to group them in a friendly easy to access way. This is where "Constellations" was born, a concept addon that I hope will be useful for those with a Project Manager mindset.

The addon needs minimal setup. Simply unzip constellations to:-
```
C:\Users\*username*\.config\opencode
```

Then edit your opencode.json with this line near the top of the json:-
```
{
	"$schema": "https://opencode.ai/config.json",
	"model": "xxx",
	"plugins": ["./constellations"],
```

Save then launch OpenCode.

Check that the extension is enabled in "Settings".

# Usage

Straight away you should see a new section for Constellations just above Recent. Constellations uses a virtual file system, so it is non destructive on your project and session list.

<img width="361" height="294" alt="ScreenRecord_20261218-085829" src="https://github.com/user-attachments/assets/b2fcd07c-a1b7-4fda-ad3b-8b03aec5db74" />

Simply click the + button to create a new constellation, for example "Desktop" to keep all your desktop projects grouped together.

Once that is done, you can add existing projects in one of two ways. Click and drag from the home project list onto the Desktop entry, or right click on the project name, and you will see "Add to Constellation", then if you added "Desktop" earlier, click that entry and your project will be added immediately.

Constellations uses a collapsible tree, so you can navigate down to session entries, collapse and expand any node on the tree at will, as well as close the tree itself to save some space for when you need more space for your Recent list.

<img width="652" height="737" alt="Screenshot_20261218-092622" src="https://github.com/user-attachments/assets/90a17d69-c2cd-45d0-a3a4-b215c7249177" />

The beauty about this little addon is you can use any name you wish for a given grouping or constellation of projects without losing your session list for a given project.

<img width="354" height="186" alt="ScreenRecord_20261218-094050" src="https://github.com/user-attachments/assets/9b574809-d158-4aa7-91bf-286a224fbca0" />

If you find value in this addon, please upvote on OpenCode's repo.
