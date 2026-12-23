# Changelog

## [2.7.2](https://github.com/chrischall/gemini-mcp/compare/v2.7.1...v2.7.2) (2026-12-23)


### Bug Fixes

* **deps:** bump @chrischall/mcp-utils to 3.17.1 ([#352](https://github.com/chrischall/gemini-mcp/issues/352)) ([d37578f](https://github.com/chrischall/gemini-mcp/commit/d37578fa14ec1db862a4d7337ec2513b0f09f697))

## [2.7.1](https://github.com/chrischall/gemini-mcp/compare/v2.7.0...v2.7.1) (2026-12-20)


### Bug Fixes

* **deps:** Bump the production-dependencies group across 1 directory with 3 updates ([#347](https://github.com/chrischall/gemini-mcp/issues/347)) ([18d6f82](https://github.com/chrischall/gemini-mcp/commit/18d6f82ce81e818082d1981746fd029d74ce8a05))
* **deps:** Bump the production-dependencies group with 2 updates ([#350](https://github.com/chrischall/gemini-mcp/issues/350)) ([660a723](https://github.com/chrischall/gemini-mcp/commit/660a723f9024b0070ca9835092475e620f08e8c7))

## [2.7.0](https://github.com/chrischall/gemini-mcp/compare/v2.6.0...v2.7.0) (2026-12-09)


### Features

* **images:** add Nano Banana 3 transparency, SVG, upscale, masks and custom sizes ([#343](https://github.com/chrischall/gemini-mcp/issues/343)) ([cb812b1](https://github.com/chrischall/gemini-mcp/commit/cb812b17db596cf72f274639aa06f80310de6d53))
* **images:** support Nano Banana 3, with 8K and priced thinking ([#341](https://github.com/chrischall/gemini-mcp/issues/341)) ([abbc36d](https://github.com/chrischall/gemini-mcp/commit/abbc36dd53bbc774691fabffa9c92dc7d8e3c59d))


### Bug Fixes

* adopt mcp-utils 3.13 shared kit (brief view, mint hints, bridge port) ([#336](https://github.com/chrischall/gemini-mcp/issues/336)) ([ec5d0bb](https://github.com/chrischall/gemini-mcp/commit/ec5d0bb890b0c4147abc953c63bfdf72ec7479a2))
* **deps:** bump mcp-utils to 3.13.1 and address 3.13 kit review follow-ups ([#339](https://github.com/chrischall/gemini-mcp/issues/339)) ([d3ba7ba](https://github.com/chrischall/gemini-mcp/commit/d3ba7bae201627a5b8c96c7b654e936a38c5de5e))
* **deps:** Bump undici ([#340](https://github.com/chrischall/gemini-mcp/issues/340)) ([b3bc7cd](https://github.com/chrischall/gemini-mcp/commit/b3bc7cdb60aa56276edfa540b6f67602ad6f8e01))
* **video:** give 4k video a 10-minute upstream timeout ([#344](https://github.com/chrischall/gemini-mcp/issues/344)) ([f9212cd](https://github.com/chrischall/gemini-mcp/commit/f9212cd04b3bf1f2af27ad8d0c96626ee9a40ca1))


### Documentation

* record the live verification of Files API images, image uris, 1080p omni and Nano Banana 3 features ([#342](https://github.com/chrischall/gemini-mcp/issues/342)) ([c20c80e](https://github.com/chrischall/gemini-mcp/commit/c20c80e92ee4987ef07c7080d0306d891a1a237a))

## [2.6.0](https://github.com/chrischall/gemini-mcp/compare/v2.5.1...v2.6.0) (2026-12-05)


### Features

* **speech:** add gemini_speech_generate and gemini_list_voices (Gemini 3.8 TTS) ([#330](https://github.com/chrischall/gemini-mcp/issues/330)) ([975a15e](https://github.com/chrischall/gemini-mcp/commit/975a15e4b597302f1a3a62ea1c312807f6571f16))
* **video:** default to omni 1.2 and add duration_seconds (3-15s) ([#329](https://github.com/chrischall/gemini-mcp/issues/329)) ([6cf5044](https://github.com/chrischall/gemini-mcp/commit/6cf5044bad7c3d872bc4928b72dfaa03dd7043a4))
* **voices:** create custom voices — design, remix and clone ([#332](https://github.com/chrischall/gemini-mcp/issues/332)) ([4625bb8](https://github.com/chrischall/gemini-mcp/commit/4625bb862dc3072d944a97a2334ed9f549cfada9))


### Bug Fixes

* **deps:** Bump cross-spawn ([#328](https://github.com/chrischall/gemini-mcp/issues/328)) ([fc37799](https://github.com/chrischall/gemini-mcp/commit/fc3779944d9b77c517e0ff4900dde9182ef1bc38))
* **deps:** Bump the production-dependencies group with 2 updates ([#322](https://github.com/chrischall/gemini-mcp/issues/322)) ([7be60c5](https://github.com/chrischall/gemini-mcp/commit/7be60c52dc25e9b981aaf15a48190e7eaba5a5a2))
* **deps:** Bump undici ([#320](https://github.com/chrischall/gemini-mcp/issues/320)) ([27a5608](https://github.com/chrischall/gemini-mcp/commit/27a5608504a2065a9487b25b8e52ac1c4d7c28bd))
* **deps:** Bump undici ([#326](https://github.com/chrischall/gemini-mcp/issues/326)) ([49d910b](https://github.com/chrischall/gemini-mcp/commit/49d910b7695c73ba093a266e34a9290a58eece8c))
* **voices:** always store clones and accept M4A recordings ([#333](https://github.com/chrischall/gemini-mcp/issues/333)) ([245df9c](https://github.com/chrischall/gemini-mcp/commit/245df9c6dabe981a0889fb0823501617b0c17e16))


### Documentation

* **voices:** record the stored-clone response, verified live ([#335](https://github.com/chrischall/gemini-mcp/issues/335)) ([70b6313](https://github.com/chrischall/gemini-mcp/commit/70b6313120569259221c8d7261120bcbb0516264))

## [2.5.1](https://github.com/chrischall/gemini-mcp/compare/v2.5.0...v2.5.1) (2026-11-07)


### Bug Fixes

* **deps:** upgrade @chrischall/mcp-utils to 3.7.2 so uploads carry only the file's bytes ([#317](https://github.com/chrischall/gemini-mcp/issues/317)) ([738fe75](https://github.com/chrischall/gemini-mcp/commit/738fe757fb7b5d94fddc0aa32ae7d5c1b21048d3))

## [2.5.0](https://github.com/chrischall/gemini-mcp/compare/v2.4.2...v2.5.0) (2026-11-06)


### Features

* **hosted:** accept uploaded r2 keys on video, music and interact ([#316](https://github.com/chrischall/gemini-mcp/issues/316)) ([360992c](https://github.com/chrischall/gemini-mcp/commit/360992c656ca160d11ab3f1d28a6c99900e8586d))


### Bug Fixes

* **deps:** Bump the production-dependencies group across 1 directory with 2 updates ([#315](https://github.com/chrischall/gemini-mcp/issues/315)) ([2802cb9](https://github.com/chrischall/gemini-mcp/commit/2802cb9f78f6136709241eb2140544ce73f1d5aa))
* **deps:** Bump the production-dependencies group with 3 updates ([#312](https://github.com/chrischall/gemini-mcp/issues/312)) ([c23d2f6](https://github.com/chrischall/gemini-mcp/commit/c23d2f6ef2840af85d84df912a45863e54a600f8))

## [2.4.2](https://github.com/chrischall/gemini-mcp/compare/v2.4.1...v2.4.2) (2026-10-20)


### Bug Fixes

* **bundle:** build set bundle zips with the shared mcp-utils writer ([#311](https://github.com/chrischall/gemini-mcp/issues/311)) ([7ecd2e7](https://github.com/chrischall/gemini-mcp/commit/7ecd2e7a434ab8e62cdb34584c624c4458cd43d6))
* **deps:** Bump dotenv ([#307](https://github.com/chrischall/gemini-mcp/issues/307)) ([e00c71f](https://github.com/chrischall/gemini-mcp/commit/e00c71fa0bce428ac56017ec414bfa34cd70e77b))


### Documentation

* **mint:** add sample prompts for the public catalog ([#310](https://github.com/chrischall/gemini-mcp/issues/310)) ([8e8c6e3](https://github.com/chrischall/gemini-mcp/commit/8e8c6e3181efeffd3b156d6965cbf44fa634a182))

## [2.4.1](https://github.com/chrischall/gemini-mcp/compare/v2.4.0...v2.4.1) (2026-10-16)


### Bug Fixes

* **images:** pin images_url fetches to public addresses; correct hosted docs and mint.yaml ([#302](https://github.com/chrischall/gemini-mcp/issues/302)) ([8a52891](https://github.com/chrischall/gemini-mcp/commit/8a528910abb933275edc52f9f49f0059bb679b88))

## [2.4.0](https://github.com/chrischall/gemini-mcp/compare/v2.3.4...v2.4.0) (2026-10-14)


### Features

* **models:** default image model to gemini-nano-banana-2.1 ([#301](https://github.com/chrischall/gemini-mcp/issues/301)) ([c30f214](https://github.com/chrischall/gemini-mcp/commit/c30f214eeef7132ce463d98fc2bb609c27651445))


### Bug Fixes

* **deps:** Bump the production-dependencies group with 2 updates ([#300](https://github.com/chrischall/gemini-mcp/issues/300)) ([dce8c3a](https://github.com/chrischall/gemini-mcp/commit/dce8c3a7263f221565523371064f02e69856ecbd))


### Documentation

* make AGENTS.md a symlink to CLAUDE.md ([#297](https://github.com/chrischall/gemini-mcp/issues/297)) ([f8234e6](https://github.com/chrischall/gemini-mcp/commit/f8234e69aaee4e7f2472fb6a87e5838ea2409d12))

## [2.3.4](https://github.com/chrischall/gemini-mcp/compare/v2.3.3...v2.3.4) (2026-10-09)


### Bug Fixes

* annotate tools truthfully and sync manifests with the served tools ([#293](https://github.com/chrischall/gemini-mcp/issues/293)) ([f4d8b4e](https://github.com/chrischall/gemini-mcp/commit/f4d8b4e29f3aaeed74955f6ea8d7c87f18c5d20b))
* declare the plugin MCP config under the mcpServers key Claude Code reads ([#296](https://github.com/chrischall/gemini-mcp/issues/296)) ([a1e37cd](https://github.com/chrischall/gemini-mcp/commit/a1e37cdd14e0057555265694330bdf5c6398550e))
* **deps:** Bump source-map-js ([#292](https://github.com/chrischall/gemini-mcp/issues/292)) ([09948ca](https://github.com/chrischall/gemini-mcp/commit/09948ca65df81d38182be6aacb2ad44bed5b9be1))
* **deps:** update @chrischall/mcp-utils to 3.0.0 ([#290](https://github.com/chrischall/gemini-mcp/issues/290)) ([3066080](https://github.com/chrischall/gemini-mcp/commit/30660807d5a682c0651e4f46e00fccad241a75a6))
* resolve low-severity audit findings ([#285](https://github.com/chrischall/gemini-mcp/issues/285)) ([84250eb](https://github.com/chrischall/gemini-mcp/commit/84250eb83fe466bc8aeb65de8004a5c880285105))
* **tools:** mark gemini_list_models as an open-world call ([#289](https://github.com/chrischall/gemini-mcp/issues/289)) ([124747a](https://github.com/chrischall/gemini-mcp/commit/124747a9a8119d2727d987a16de824bec0e376b0))


### Documentation

* describe per-session state against the one-user-per-process deployment ([#288](https://github.com/chrischall/gemini-mcp/issues/288)) ([58abdea](https://github.com/chrischall/gemini-mcp/commit/58abdeae64b53a5bcada822741fcf72431a99731)), closes [#286](https://github.com/chrischall/gemini-mcp/issues/286)
* fix the upload confirm indentation and the API key label ([#295](https://github.com/chrischall/gemini-mcp/issues/295)) ([d3b65fe](https://github.com/chrischall/gemini-mcp/commit/d3b65fe005326bae3cb3f76fbf65f5c303caa9f5))

## [2.3.3](https://github.com/chrischall/gemini-mcp/compare/v2.3.2...v2.3.3) (2026-10-07)


### Bug Fixes

* **deps:** allow skipping confirmation prompts on clients that never show them (mcp-utils 2.15.0) ([#282](https://github.com/chrischall/gemini-mcp/issues/282)) ([00f3ad4](https://github.com/chrischall/gemini-mcp/commit/00f3ad47ceec891495e25c5b6e5083e342b84097))


### Documentation

* document MCP_CONFIRM_ELICITATION ([#284](https://github.com/chrischall/gemini-mcp/issues/284)) ([37737ea](https://github.com/chrischall/gemini-mcp/commit/37737ea486ac684283c5f5e4132d8d009dfa63e1))

## [2.3.2](https://github.com/chrischall/gemini-mcp/compare/v2.3.1...v2.3.2) (2026-10-05)


### Bug Fixes

* **deps:** Bump dotenv ([#279](https://github.com/chrischall/gemini-mcp/issues/279)) ([520d83a](https://github.com/chrischall/gemini-mcp/commit/520d83adb278135f2692dc4551336344ba7c235f))
* **deps:** require @chrischall/mcp-utils 2.14.0 and MCP SDK 2.3.0 ([#281](https://github.com/chrischall/gemini-mcp/issues/281)) ([f468be5](https://github.com/chrischall/gemini-mcp/commit/f468be5ee4c0f2788d6ac8c8350deb6a37f911b7))

## [2.3.1](https://github.com/chrischall/gemini-mcp/compare/v2.3.0...v2.3.1) (2026-10-03)


### Bug Fixes

* **deps:** adopt @chrischall/mcp-utils 2.12.0 output kit and MIME sniffer ([#272](https://github.com/chrischall/gemini-mcp/issues/272)) ([9487361](https://github.com/chrischall/gemini-mcp/commit/9487361e4823a25b9f106fa696f29bbf7ffbe520))
* **deps:** bump @chrischall/mcp-utils to 2.13.0 ([#276](https://github.com/chrischall/gemini-mcp/issues/276)) ([ee74454](https://github.com/chrischall/gemini-mcp/commit/ee74454ee829271ff46b15892f6e45109540dbb0))
* **deps:** Bump the production-dependencies group with 2 updates ([#267](https://github.com/chrischall/gemini-mcp/issues/267)) ([b75ed0b](https://github.com/chrischall/gemini-mcp/commit/b75ed0b56582003402fcc3a6cca6a336b4551691))
* **images:** confine local reference images to GEMINI_REFERENCE_DIR ([#275](https://github.com/chrischall/gemini-mcp/issues/275)) ([3f5c0c0](https://github.com/chrischall/gemini-mcp/commit/3f5c0c02bbc05c9b7554881c81768256e21584fd))
* **interact:** stop sidecar lookups from creating the output directory ([#274](https://github.com/chrischall/gemini-mcp/issues/274)) ([ea2fe61](https://github.com/chrischall/gemini-mcp/commit/ea2fe612d269fb6216307c05de12fbc53cf8291b))
* keep credentials and report edge_blocked on CDN/WAF blocks (mcp-utils 2.10.0) ([#270](https://github.com/chrischall/gemini-mcp/issues/270)) ([2d146ee](https://github.com/chrischall/gemini-mcp/commit/2d146eec21ba861d9c74a6c84f1d47fd7331feba))
* keep write approvals valid across a hosted restart (mcp-utils 2.11.0) ([#271](https://github.com/chrischall/gemini-mcp/issues/271)) ([6ee246b](https://github.com/chrischall/gemini-mcp/commit/6ee246bc13394a7f4612ff32e7048fce3e0c70c8))
* report CDN/WAF blocks as edge_blocked, not a rejected credential (mcp-utils 2.9.0) ([#269](https://github.com/chrischall/gemini-mcp/issues/269)) ([3ce2fe1](https://github.com/chrischall/gemini-mcp/commit/3ce2fe1df142ca029d0b8a0bb13f9563b2a337ed))

## [2.3.0](https://github.com/chrischall/gemini-mcp/compare/v2.2.0...v2.3.0) (2026-09-25)


### Features

* **files:** confine local-file uploads to GEMINI_UPLOAD_DIR when set ([#264](https://github.com/chrischall/gemini-mcp/issues/264)) ([cd8b809](https://github.com/chrischall/gemini-mcp/commit/cd8b809ee34e1dfd398cd4f5652f79f4a54ed6b4))


### Bug Fixes

* **deps:** Bump dotenv in the production-majors group ([#261](https://github.com/chrischall/gemini-mcp/issues/261)) ([fd9ba0e](https://github.com/chrischall/gemini-mcp/commit/fd9ba0e7e8ed830f9d1194ae901a8c053cc24217))
* **images:** refuse unidentifiable local reference images instead of sending them as PNG ([#263](https://github.com/chrischall/gemini-mcp/issues/263)) ([62403f0](https://github.com/chrischall/gemini-mcp/commit/62403f079bcf9489767d75fdde51422f3128f485))

## [2.2.0](https://github.com/chrischall/gemini-mcp/compare/v2.1.4...v2.2.0) (2026-09-24)


### Features

* confirm writes with a preview token instead of confirm: true ([#257](https://github.com/chrischall/gemini-mcp/issues/257)) ([5e8b59b](https://github.com/chrischall/gemini-mcp/commit/5e8b59b39ebd6e62416139ffa1dc01816097dc43))

## [2.1.4](https://github.com/chrischall/gemini-mcp/compare/v2.1.3...v2.1.4) (2026-09-23)


### Bug Fixes

* keep the hosted library when GEMINI_API_KEY is rotated, and upload local media files under their real MIME type ([#253](https://github.com/chrischall/gemini-mcp/issues/253)) ([4162f81](https://github.com/chrischall/gemini-mcp/commit/4162f81c8f8179f61a9df496edd2840db2b40f44))


### Refactor

* share the tenant resolver between the hosted library and media sink ([#256](https://github.com/chrischall/gemini-mcp/issues/256)) ([c17e023](https://github.com/chrischall/gemini-mcp/commit/c17e0230155e63d262fd9f12197f7bae0b82375c)), closes [#254](https://github.com/chrischall/gemini-mcp/issues/254)

## [2.1.3](https://github.com/chrischall/gemini-mcp/compare/v2.1.2...v2.1.3) (2026-09-23)


### Bug Fixes

* **deps:** require zod ^4.6.5 to match @chrischall/mcp-utils 2.4.0 ([#252](https://github.com/chrischall/gemini-mcp/issues/252)) ([4c49c0a](https://github.com/chrischall/gemini-mcp/commit/4c49c0aaf886ddd09a0cdff4716f7b51bb5cb9fd)), closes [#250](https://github.com/chrischall/gemini-mcp/issues/250)
* **deps:** upgrade @chrischall/mcp-utils to 2.4.0 and @fetchproxy/* to 3.2.0 ([#249](https://github.com/chrischall/gemini-mcp/issues/249)) ([1bf3fe9](https://github.com/chrischall/gemini-mcp/commit/1bf3fe98e35d7fe54a66c74fcc69967df79f2b78))

## [2.1.2](https://github.com/chrischall/gemini-mcp/compare/v2.1.1...v2.1.2) (2026-09-21)


### Documentation

* fix AGENTS.md's self-description, and guard it against drifting again ([#245](https://github.com/chrischall/gemini-mcp/issues/245)) ([820ea3a](https://github.com/chrischall/gemini-mcp/commit/820ea3a45c9a98f84daf4d39b8af8d4c328db179)), closes [#243](https://github.com/chrischall/gemini-mcp/issues/243)

## [2.1.1](https://github.com/chrischall/gemini-mcp/compare/v2.1.0...v2.1.1) (2026-09-21)


### Documentation

* AGENTS.md pointed at a directory that does not exist ([#242](https://github.com/chrischall/gemini-mcp/issues/242)) ([763c371](https://github.com/chrischall/gemini-mcp/commit/763c371a847b9b571e59db38b5dcf37bb234fc6b))

## [2.1.0](https://github.com/chrischall/gemini-mcp/compare/v2.0.0...v2.1.0) (2026-09-19)


### Features

* **deps:** take mcp-utils 1.0.0 for a modern-era stdio server ([#238](https://github.com/chrischall/gemini-mcp/issues/238)) ([0b5d7dd](https://github.com/chrischall/gemini-mcp/commit/0b5d7dd34a43df11749e8a05a8ea0c06dc686342))


### Bug Fixes

* **deps:** raise the manifest node floor to match mcp-utils 1.0.0 ([#239](https://github.com/chrischall/gemini-mcp/issues/239)) ([07065ad](https://github.com/chrischall/gemini-mcp/commit/07065adfee3ba427978a0f7c58c7cf798d1f93bd))
* **mcp:** name the v2 notify channel in the heartbeat diagnostic ([#236](https://github.com/chrischall/gemini-mcp/issues/236)) ([37959e8](https://github.com/chrischall/gemini-mcp/commit/37959e8b52d81232af3b093569ced03689296087)), closes [#234](https://github.com/chrischall/gemini-mcp/issues/234)

## [2.0.0](https://github.com/chrischall/gemini-mcp/compare/v1.14.2...v2.0.0) (2026-09-19)


### ⚠ BREAKING CHANGES

* **mcp:** migrate server to SDK v2 ([#233](https://github.com/chrischall/gemini-mcp/issues/233))

### Features

* **mcp:** migrate server to SDK v2 ([#233](https://github.com/chrischall/gemini-mcp/issues/233)) ([8211e74](https://github.com/chrischall/gemini-mcp/commit/8211e74531939c84b977233f3043651a66525a94))

## [1.14.2](https://github.com/chrischall/gemini-mcp/compare/v1.14.1...v1.14.2) (2026-09-13)


### Bug Fixes

* **deps:** Bump zod in the production-dependencies group ([#230](https://github.com/chrischall/gemini-mcp/issues/230)) ([4d3155b](https://github.com/chrischall/gemini-mcp/commit/4d3155bca848d914db4479df75816b6300a35788))

## [1.14.1](https://github.com/chrischall/gemini-mcp/compare/v1.14.0...v1.14.1) (2026-09-10)


### Bug Fixes

* **deps:** @chrischall/mcp-utils 0.26.1 ([#227](https://github.com/chrischall/gemini-mcp/issues/227)) ([95ff392](https://github.com/chrischall/gemini-mcp/commit/95ff392edf46f00d1d2eff06dc4e1bb151f71d85))
* **deps:** Bump hono from 4.13.0 to 4.13.7 ([#225](https://github.com/chrischall/gemini-mcp/issues/225)) ([40f2b60](https://github.com/chrischall/gemini-mcp/commit/40f2b6051bea4f5c688ad93a43386c3211e05a38))
* **deps:** declare the peer floors mcp-utils 0.26.1 requires ([#228](https://github.com/chrischall/gemini-mcp/issues/228)) ([cd086a7](https://github.com/chrischall/gemini-mcp/commit/cd086a741b603ce985619eeb99e636c95564e449))

## [1.14.0](https://github.com/chrischall/gemini-mcp/compare/v1.13.0...v1.14.0) (2026-09-09)


### Features

* **hosted:** add gemini_view_media so a model can see what it generated ([#220](https://github.com/chrischall/gemini-mcp/issues/220)) ([701cd40](https://github.com/chrischall/gemini-mcp/commit/701cd40fe664e1d6606ae31716ea8ce0a7fc628f))
* **hosted:** give the object store the sidecar the filesystem had ([#222](https://github.com/chrischall/gemini-mcp/issues/222)) ([4827ea3](https://github.com/chrischall/gemini-mcp/commit/4827ea37945b637c6cb2b8670946e60da6efa96e))
* **media:** omni GA with resolution + extend, and a working Lyria shape ([#216](https://github.com/chrischall/gemini-mcp/issues/216)) ([7638f84](https://github.com/chrischall/gemini-mcp/commit/7638f84195ea96ece745a9a473352748e5c790ed))


### Bug Fixes

* **jobs:** gate an idempotency replay on the request, not just the key ([#219](https://github.com/chrischall/gemini-mcp/issues/219)) ([38ad043](https://github.com/chrischall/gemini-mcp/commit/38ad0439b1d1f28a4a1c962b6bc5f5e5631266f0))


### Performance

* **storage:** keep chain lookups off records that cannot answer them ([#224](https://github.com/chrischall/gemini-mcp/issues/224)) ([9988770](https://github.com/chrischall/gemini-mcp/commit/998877043d0382c82a093b5b08492ad5cdd49527)), closes [#223](https://github.com/chrischall/gemini-mcp/issues/223)

## [1.13.0](https://github.com/chrischall/gemini-mcp/compare/v1.12.0...v1.13.0) (2026-09-04)


### Features

* **tools:** minify every response — no formatting whitespace on any payload ([#204](https://github.com/chrischall/gemini-mcp/issues/204)) ([0243fb1](https://github.com/chrischall/gemini-mcp/commit/0243fb12f7c3732b933dc519587c60a1055b51b4))


### Bug Fixes

* **build:** restore the literal em dash in the package description ([#207](https://github.com/chrischall/gemini-mcp/issues/207)) ([aafb97e](https://github.com/chrischall/gemini-mcp/commit/aafb97e013a6c294182a632f66f2b7e6ead84546))


### Refactor

* **tools:** drop the unwired view.ts; media URLs ARE this server's product ([#208](https://github.com/chrischall/gemini-mcp/issues/208)) ([ef0fd9b](https://github.com/chrischall/gemini-mcp/commit/ef0fd9b320e56aba2e12c4106dc63059c02fceb4))


### Documentation

* **mint:** declare GEMINI_RATE_CARD in mint.yaml ([#198](https://github.com/chrischall/gemini-mcp/issues/198)) ([932eff4](https://github.com/chrischall/gemini-mcp/commit/932eff48df8e08eb92d058dab239ae9b061431f7))

## [1.12.0](https://github.com/chrischall/gemini-mcp/compare/v1.11.1...v1.12.0) (2026-08-30)


### Features

* add gemini_healthcheck ([#185](https://github.com/chrischall/gemini-mcp/issues/185)) ([01e02d3](https://github.com/chrischall/gemini-mcp/commit/01e02d3cb26488a6e5ef6055fb5ace639136ce08))

## [1.11.1](https://github.com/chrischall/gemini-mcp/compare/v1.11.0...v1.11.1) (2026-08-28)


### Bug Fixes

* **egress:** declare every host the server dials in mint.yaml ([#183](https://github.com/chrischall/gemini-mcp/issues/183)) ([c43f75c](https://github.com/chrischall/gemini-mcp/commit/c43f75c69e67eb3e87d50d493e587274ec6da55e))

## [1.11.0](https://github.com/chrischall/gemini-mcp/compare/v1.10.0...v1.11.0) (2026-08-28)


### Features

* **usage:** estimate what a call cost in USD, from a dated rate card ([#180](https://github.com/chrischall/gemini-mcp/issues/180)) ([25681ca](https://github.com/chrischall/gemini-mcp/commit/25681ca56f165a4c6511fcd48cb0a17d0f68f763))
* **usage:** report what each call cost in tokens, and add a session total ([#176](https://github.com/chrischall/gemini-mcp/issues/176)) ([732b2b4](https://github.com/chrischall/gemini-mcp/commit/732b2b4e45a8f0f7934a3e4742d9ef2ac098bb1c))


### Bug Fixes

* **pricing:** correct omni's rates, which were three-quarters wrong ([#182](https://github.com/chrischall/gemini-mcp/issues/182)) ([0133d4d](https://github.com/chrischall/gemini-mcp/commit/0133d4d878ee389100cc7f3340746efee320183e))


### Documentation

* declare gemini_token_usage everywhere, and guard the surface ([#179](https://github.com/chrischall/gemini-mcp/issues/179)) ([e2452e5](https://github.com/chrischall/gemini-mcp/commit/e2452e520795d53115ed24ddec768a3ac70ede65))

## [1.10.0](https://github.com/chrischall/gemini-mcp/compare/v1.9.0...v1.10.0) (2026-08-26)


### Features

* **tools:** report the shape gemini_interact and gemini_video_generate produced ([#169](https://github.com/chrischall/gemini-mcp/issues/169)) ([216cc81](https://github.com/chrischall/gemini-mcp/commit/216cc8134badc1b7b65f53fd2400e50fc0433916))

## [1.9.0](https://github.com/chrischall/gemini-mcp/compare/v1.8.0...v1.9.0) (2026-08-24)


### Features

* **tools:** ask for landscape or portrait in the words people use ([#162](https://github.com/chrischall/gemini-mcp/issues/162)) ([a2dc6da](https://github.com/chrischall/gemini-mcp/commit/a2dc6da7f5bed594dcdb409da8f9e9b7a98f2b1a))

## [1.8.0](https://github.com/chrischall/gemini-mcp/compare/v1.7.0...v1.8.0) (2026-08-22)


### Features

* **video:** uri delivery, chained-404 diagnosis, and recovery of lost generations ([#157](https://github.com/chrischall/gemini-mcp/issues/157)) ([e13774d](https://github.com/chrischall/gemini-mcp/commit/e13774d2654a31456f1462ca34d7ff0169db7635))


### Bug Fixes

* **client:** keep the api key on one host, cap the download, and read parts by type ([#159](https://github.com/chrischall/gemini-mcp/issues/159)) ([f643a5c](https://github.com/chrischall/gemini-mcp/commit/f643a5ceb7d5441cb225c080f51269ca76ad05dd)), closes [#158](https://github.com/chrischall/gemini-mcp/issues/158)


### Documentation

* record why the signed upload URL cannot serve a mobile caller ([#155](https://github.com/chrischall/gemini-mcp/issues/155)) ([ac7f642](https://github.com/chrischall/gemini-mcp/commit/ac7f642ba2e2ed5ebb54e9377a815f0ee228de52))

## [1.7.0](https://github.com/chrischall/gemini-mcp/compare/v1.6.2...v1.7.0) (2026-08-19)


### Features

* **jobs:** persist async jobs so a hosted generation survives the machine stopping ([#152](https://github.com/chrischall/gemini-mcp/issues/152)) ([8eb8100](https://github.com/chrischall/gemini-mcp/commit/8eb8100381e5cf0738465f013165fc7e7301403d))

## [1.6.2](https://github.com/chrischall/gemini-mcp/compare/v1.6.1...v1.6.2) (2026-08-18)


### Bug Fixes

* **uploads:** bind media and upload links to one base, and stop losing the real error ([#147](https://github.com/chrischall/gemini-mcp/issues/147)) ([d74463d](https://github.com/chrischall/gemini-mcp/commit/d74463d89a8b61b4899cc5fbefe3753ee5290314))

## [1.6.1](https://github.com/chrischall/gemini-mcp/compare/v1.6.0...v1.6.1) (2026-08-07)


### Bug Fixes

* **storage:** give links the full life the store allows, and stop shadowing a constant ([#140](https://github.com/chrischall/gemini-mcp/issues/140)) ([414830e](https://github.com/chrischall/gemini-mcp/commit/414830e2307e29783ad0214f3f9ed358a64d9404))

## [1.6.0](https://github.com/chrischall/gemini-mcp/compare/v1.5.1...v1.6.0) (2026-08-07)


### Features

* **storage:** back media, uploads and the library with mcp-host's blob store ([#137](https://github.com/chrischall/gemini-mcp/issues/137)) ([8e9d2d4](https://github.com/chrischall/gemini-mcp/commit/8e9d2d4e541416b29caab2fa2abd062cb3048b9d))

## [1.5.1](https://github.com/chrischall/gemini-mcp/compare/v1.5.0...v1.5.1) (2026-08-01)


### Bug Fixes

* **client:** stop invoking fetch with a foreign receiver in the Files API upload ([#130](https://github.com/chrischall/gemini-mcp/issues/130)) ([71560cc](https://github.com/chrischall/gemini-mcp/commit/71560ccab1440cc7ee9ab4e758c937af38dcea5b))

## [1.5.0](https://github.com/chrischall/gemini-mcp/compare/v1.4.0...v1.5.0) (2026-08-01)


### Features

* **connector:** signed upload URLs, persistent character/style library, and set bundles ([#126](https://github.com/chrischall/gemini-mcp/issues/126)) ([5a0157c](https://github.com/chrischall/gemini-mcp/commit/5a0157c8028c6b20642deb2cd275d0d35b3e9fa8))


### Bug Fixes

* **connector:** address PR [#126](https://github.com/chrischall/gemini-mcp/issues/126) review follow-ups (nits from [#127](https://github.com/chrischall/gemini-mcp/issues/127)) ([#129](https://github.com/chrischall/gemini-mcp/issues/129)) ([754dde1](https://github.com/chrischall/gemini-mcp/commit/754dde1903cd2c930fab70f47d0404789b673c7d))

## [1.4.0](https://github.com/chrischall/gemini-mcp/compare/v1.3.0...v1.4.0) (2026-07-30)


### Features

* **media:** survive expired links, partial batch failures, and replayed results ([#122](https://github.com/chrischall/gemini-mcp/issues/122)) ([7ce319e](https://github.com/chrischall/gemini-mcp/commit/7ce319eebbf70aef465d2fb1188c90240b616ea9))


### Bug Fixes

* **media:** tenant-namespace r2_keys, align replay refresh, stop advertising r2_key on stdio ([#125](https://github.com/chrischall/gemini-mcp/issues/125)) ([46bd514](https://github.com/chrischall/gemini-mcp/commit/46bd51450e46fafe9ddca81998c7993c569aecbc))

## [1.3.0](https://github.com/chrischall/gemini-mcp/compare/v1.2.0...v1.3.0) (2026-07-29)


### Features

* **media:** return an openable URL for every hosted generation ([#119](https://github.com/chrischall/gemini-mcp/issues/119)) ([a9e761a](https://github.com/chrischall/gemini-mcp/commit/a9e761a9fff26baf0847ec9487ec9e5954b8eddb))

## [1.2.0](https://github.com/chrischall/gemini-mcp/compare/v1.1.0...v1.2.0) (2026-07-29)


### Features

* **media:** accept images_url and images_file_uris on video and music too ([#115](https://github.com/chrischall/gemini-mcp/issues/115)) ([3622e2b](https://github.com/chrischall/gemini-mcp/commit/3622e2b866e6dd1ff280a25b56a2d239fd9212e4))


### Bug Fixes

* **files:** restore gemini_upload_file's "upload" display-name fallback ([#118](https://github.com/chrischall/gemini-mcp/issues/118)) ([f42d4d6](https://github.com/chrischall/gemini-mcp/commit/f42d4d60540098a6041a52cdfc35d84ac823d0e6)), closes [#116](https://github.com/chrischall/gemini-mcp/issues/116)

## [1.1.0](https://github.com/chrischall/gemini-mcp/compare/v1.0.4...v1.1.0) (2026-07-29)


### Features

* **images:** reference images by URL or Files API uri instead of base64 ([#111](https://github.com/chrischall/gemini-mcp/issues/111)) ([9f9e76a](https://github.com/chrischall/gemini-mcp/commit/9f9e76a14a460ff2d0adb4f9071caac1c9caf1f0))


### Bug Fixes

* **images:** refuse every v4-bearing IPv6 prefix, not just IPv4-mapped ([#114](https://github.com/chrischall/gemini-mcp/issues/114)) ([485197d](https://github.com/chrischall/gemini-mcp/commit/485197d0fcb7dbca68a1381c634b549080d6b9dd)), closes [#112](https://github.com/chrischall/gemini-mcp/issues/112)

## [1.0.4](https://github.com/chrischall/gemini-mcp/compare/v1.0.3...v1.0.4) (2026-07-27)


### Bug Fixes

* **deps:** require @chrischall/mcp-connector &gt;=1.1.1 ([#105](https://github.com/chrischall/gemini-mcp/issues/105)) ([4ea0c1f](https://github.com/chrischall/gemini-mcp/commit/4ea0c1f88a7eece12423bc57b2ad201880d7a921))

## [1.0.3](https://github.com/chrischall/gemini-mcp/compare/v1.0.2...v1.0.3) (2026-07-19)


### Bug Fixes

* **client:** wait out interactions-store lag for 120s, not 6s ([#86](https://github.com/chrischall/gemini-mcp/issues/86)) ([ccfe5bc](https://github.com/chrischall/gemini-mcp/commit/ccfe5bc80a0a5adfccafa1e9cae5df1470c44f88))
* **interact:** recover expired chains from sidecars instead of failing ([#83](https://github.com/chrischall/gemini-mcp/issues/83)) ([77fde2d](https://github.com/chrischall/gemini-mcp/commit/77fde2d43ddddc2a146773dc350d45c04b00ee11))
* **interact:** stop blaming the chain for every 404 on a chained request ([#85](https://github.com/chrischall/gemini-mcp/issues/85)) ([656e0c1](https://github.com/chrischall/gemini-mcp/commit/656e0c115b620339eb3a258aa1dce219ca4e679a))
* **tests:** exclude agent worktrees from vitest collection ([#88](https://github.com/chrischall/gemini-mcp/issues/88)) ([abb6b17](https://github.com/chrischall/gemini-mcp/commit/abb6b17b6323d7b54aee550a835ffdd96d6a3bb4))


### Refactor

* **tools:** inject the GeminiClient into the tool registrars ([#89](https://github.com/chrischall/gemini-mcp/issues/89)) ([3bf6411](https://github.com/chrischall/gemini-mcp/commit/3bf6411da38b460e845963a26bb7dd508a694387))

## [1.0.2](https://github.com/chrischall/gemini-mcp/compare/v1.0.1...v1.0.2) (2026-07-19)


### Documentation

* replace duplicated fleet policy with a pointer ([#81](https://github.com/chrischall/gemini-mcp/issues/81)) ([67cde08](https://github.com/chrischall/gemini-mcp/commit/67cde084a68f7be4466457c2b93a08768362fdd1))

## [1.0.1](https://github.com/chrischall/gemini-mcp/compare/v1.0.0...v1.0.1) (2026-07-13)


### Bug Fixes

* **plugin:** move SKILL.md into skills/ directory so plugin skills load ([#78](https://github.com/chrischall/gemini-mcp/issues/78)) ([529ffb5](https://github.com/chrischall/gemini-mcp/commit/529ffb57effd92483305cff4a7e632e4c2815f03))
* **plugin:** stage root SKILL.md copy in CI so mcp-publish keeps working ([#80](https://github.com/chrischall/gemini-mcp/issues/80)) ([511d901](https://github.com/chrischall/gemini-mcp/commit/511d901f0e40a5e336c71df833b0e8354dd52070))

## [1.0.0](https://github.com/chrischall/gemini-mcp/compare/v0.9.0...v1.0.0) (2026-07-08)


### ⚠ BREAKING CHANGES

* the three image tool names changed; update any saved references. MCP clients rediscover tools dynamically.

### Features

* media-first tool rename + video (omni) and music (Lyria) generation ([#70](https://github.com/chrischall/gemini-mcp/issues/70)) ([078f18d](https://github.com/chrischall/gemini-mcp/commit/078f18d0099e432e50c0894714b9343204bbd161))


### Documentation

* describe video/music in SKILL.md trigger + README intro (auto-review [#72](https://github.com/chrischall/gemini-mcp/issues/72)) ([#74](https://github.com/chrischall/gemini-mcp/issues/74)) ([a7b0955](https://github.com/chrischall/gemini-mcp/commit/a7b0955fd48b3a36ad070f35722a7a532deb0bb5))

## [0.9.0](https://github.com/chrischall/gemini-mcp/compare/v0.8.0...v0.9.0) (2026-07-08)


### Features

* idempotency guard for generation calls after host timeouts ([#65](https://github.com/chrischall/gemini-mcp/issues/65)) ([7a065b3](https://github.com/chrischall/gemini-mcp/commit/7a065b329476a21c63dc4734be088d730f9045f3))
* surface host-timeout diagnostics and steer slow configs ([#61](https://github.com/chrischall/gemini-mcp/issues/61)) ([cba7651](https://github.com/chrischall/gemini-mcp/commit/cba7651a3ad52ce1d9b3aeea552c3949d0d1b41a))

## [0.8.0](https://github.com/chrischall/gemini-mcp/compare/v0.7.2...v0.8.0) (2026-07-07)


### Features

* **timeout:** configurable timeouts, progress heartbeat, and interaction-id sidecar for timeout recovery ([#54](https://github.com/chrischall/gemini-mcp/issues/54)) ([b20edc5](https://github.com/chrischall/gemini-mcp/commit/b20edc56f39c047bedb047373f315f59a2938bb4))


### Bug Fixes

* bump @chrischall/mcp-utils to 0.12.0 ([#58](https://github.com/chrischall/gemini-mcp/issues/58)) ([4a6e828](https://github.com/chrischall/gemini-mcp/commit/4a6e8288e7178814eb79f345c0d476be2b10a959))
* confirm-gate local-file image inputs before upload to Gemini ([#55](https://github.com/chrischall/gemini-mcp/issues/55)) ([e19a152](https://github.com/chrischall/gemini-mcp/commit/e19a15217b542cfac863cacc3d66b5cf45adf76c))
* restore sharedImageSchema JSDoc + order-independent interact-continue test ([#57](https://github.com/chrischall/gemini-mcp/issues/57)) ([816c699](https://github.com/chrischall/gemini-mcp/commit/816c699c82105f96663df9b0f0b1847ac87062a1))


### Documentation

* **claude:** follow-up issues now also open on pass-with-nits ([#49](https://github.com/chrischall/gemini-mcp/issues/49)) ([1d20cea](https://github.com/chrischall/gemini-mcp/commit/1d20cead9f01be0a48c539be072374a58a2cc804))
* document first-party dependency-bump label exception ([#60](https://github.com/chrischall/gemini-mcp/issues/60)) ([4c7abe4](https://github.com/chrischall/gemini-mcp/commit/4c7abe41d9a78b032bdfbffe4bff25eee30c402d))

## [0.7.2](https://github.com/chrischall/gemini-mcp/compare/v0.7.1...v0.7.2) (2026-07-06)


### Bug Fixes

* **images:** always resolve input paths to absolute; drop redundant resolve() calls ([#48](https://github.com/chrischall/gemini-mcp/issues/48)) ([a998545](https://github.com/chrischall/gemini-mcp/commit/a998545150ca1dfe6721ab8ac8506f4ff3e2a947))
* **interact:** drop re-attached prior outputs on chained calls; warn in schema and hint ([#46](https://github.com/chrischall/gemini-mcp/issues/46)) ([f4bdc2d](https://github.com/chrischall/gemini-mcp/commit/f4bdc2d14689d280802fa2da298744a3eff17666))

## [0.7.1](https://github.com/chrischall/gemini-mcp/compare/v0.7.0...v0.7.1) (2026-07-06)


### Bug Fixes

* **client:** retry chained interact 404s — interactions store is eventually consistent ([#44](https://github.com/chrischall/gemini-mcp/issues/44)) ([c2f3a8a](https://github.com/chrischall/gemini-mcp/commit/c2f3a8af051a86c2c184b947ec3597058973a265))

## [0.7.0](https://github.com/chrischall/gemini-mcp/compare/v0.6.1...v0.7.0) (2026-07-06)


### Features

* **interact:** image_search grounding via search_types, plus prompting playbook ([#43](https://github.com/chrischall/gemini-mcp/issues/43)) ([8f82bda](https://github.com/chrischall/gemini-mcp/commit/8f82bda20f76d792a00a8e31937bb32c6bbd6849))
* **tools:** steer iterative edits to gemini_interact, add continue_last, default to gemini-3.1-flash-image ([#39](https://github.com/chrischall/gemini-mcp/issues/39)) ([529b404](https://github.com/chrischall/gemini-mcp/commit/529b404a575b372c10096758b5185baa7689c148))


### Bug Fixes

* **client:** drop obsolete Api-Revision header — Interactions API is GA ([#42](https://github.com/chrischall/gemini-mcp/issues/42)) ([a24fb24](https://github.com/chrischall/gemini-mcp/commit/a24fb24849793558be70397df242b177b6ad432d))

## [0.6.1](https://github.com/chrischall/gemini-mcp/compare/v0.6.0...v0.6.1) (2026-07-05)


### Documentation

* refresh CLAUDE.md and document auto-review follow-up convention ([#29](https://github.com/chrischall/gemini-mcp/issues/29)) ([bc0875c](https://github.com/chrischall/gemini-mcp/commit/bc0875c671f728fcb9ed97f9d69d97b8d38713e1))
* require Conventional Commit PR titles for release-please ([#25](https://github.com/chrischall/gemini-mcp/issues/25)) ([6c222e2](https://github.com/chrischall/gemini-mcp/commit/6c222e2e6d91bb31929f05257c6536477561599d))

## [0.6.0](https://github.com/chrischall/gemini-mcp/compare/v0.5.0...v0.6.0) (2026-06-13)


### Features

* local video input via video_path (Files API upload) for video-to-image ([#22](https://github.com/chrischall/gemini-mcp/issues/22)) ([1daa563](https://github.com/chrischall/gemini-mcp/commit/1daa5637210e884dad8f595ea503260aba765a71)), closes [#8](https://github.com/chrischall/gemini-mcp/issues/8)


### Bug Fixes

* bot PRs bypass the CI gate unconditionally ([#20](https://github.com/chrischall/gemini-mcp/issues/20)) ([d310f5a](https://github.com/chrischall/gemini-mcp/commit/d310f5a8ebe98cbc6a8d047fccd82ea08a93092f))


### Documentation

* add CLAUDE.md ([#16](https://github.com/chrischall/gemini-mcp/issues/16)) ([036836e](https://github.com/chrischall/gemini-mcp/commit/036836e407f9d0dd4ceedc9849bf4ee29f43af33))
* add MIT LICENSE file and README badges ([#18](https://github.com/chrischall/gemini-mcp/issues/18)) ([b91e5bd](https://github.com/chrischall/gemini-mcp/commit/b91e5bde1bb7da5771cf027256942bda5687e1e3))

## [0.5.0](https://github.com/chrischall/gemini-mcp/compare/v0.4.0...v0.5.0) (2026-06-09)


### Features

* migrate both Gemini paths to the shared client (timeout + 429 retry) ([#14](https://github.com/chrischall/gemini-mcp/issues/14)) ([4e87191](https://github.com/chrischall/gemini-mcp/commit/4e8719127a150658570f2e9a21a3c6cfdea76084))

## [0.4.0](https://github.com/chrischall/gemini-mcp/compare/v0.3.0...v0.4.0) (2026-06-08)


### Features

* GEMINI_INPUT_DIR resolution + from_clipboard image ingestion ([#12](https://github.com/chrischall/gemini-mcp/issues/12)) ([aaa761f](https://github.com/chrischall/gemini-mcp/commit/aaa761fafb1a46ea1ba35e77695dbd5743dc78de))


### Documentation

* **skill:** add verified macOS clipboard workaround for reference images ([#11](https://github.com/chrischall/gemini-mcp/issues/11)) ([06ab419](https://github.com/chrischall/gemini-mcp/commit/06ab419c3fc37b82e5d98ba9bca934fcf625195b))
* **skill:** correct chat-pasted-image guidance (bytes aren't reachable) ([#9](https://github.com/chrischall/gemini-mcp/issues/9)) ([e441f87](https://github.com/chrischall/gemini-mcp/commit/e441f878a223ae0d85c892bf887ef7716949effa))

## [0.3.0](https://github.com/chrischall/gemini-mcp/compare/v0.2.0...v0.3.0) (2026-06-08)


### Features

* Google Search grounding + video-to-image ([#7](https://github.com/chrischall/gemini-mcp/issues/7)) ([1b68773](https://github.com/chrischall/gemini-mcp/commit/1b68773712e102a86faf4740b8a04aa51e84df75))
* image input by value, seed, filenames, set references ([#4](https://github.com/chrischall/gemini-mcp/issues/4)) ([09d2844](https://github.com/chrischall/gemini-mcp/commit/09d28445b8384fa9a05a4674e00cc00f981124c5))

## [0.2.0](https://github.com/chrischall/gemini-mcp/compare/v0.1.0...v0.2.0) (2026-06-08)


### Features

* initial gemini-mcp implementation ([#1](https://github.com/chrischall/gemini-mcp/issues/1)) ([a3560d5](https://github.com/chrischall/gemini-mcp/commit/a3560d5205053e88c35f195cdff57d052ef2a15c))


### Documentation

* gemini-mcp design spec ([ee66721](https://github.com/chrischall/gemini-mcp/commit/ee6672193c0350266bcc30dc22107ec65affd773))
* gemini-mcp implementation plan ([4b7fae2](https://github.com/chrischall/gemini-mcp/commit/4b7fae272e9ee3e4bf73b3535e6866c33ec6349c))
