/* Swing Fit campaign measurement: settings and the reviewed campaign allowlist.
   Loaded ONLY when the measurement switch near the end of index.html is on. Switching it on needs the owner's approval
   and the updated privacy policy published first.

   provider  "goatcounter" (counts at an approved GoatCounter site) or "collector" (plain JSON to an approved endpoint).
             Empty: nothing is sent even if the switch is on.
   endpoint  https only. For GoatCounter: "https://<site code>.goatcounter.com/count". No query string.

   Allowlist: one line per approved link, "source/medium/content", under its campaign. Lower case letters, digits and
   underscores only, at most 40 characters each. A visit whose four utm_ tags do not match a line exactly is counted
   as "unattributed". Never use personal names, email addresses, subscriber IDs or individual member codes.
   Keep this list identical to CAMPAIGN_REGISTER.csv in the private project folder
   (check with: node tools/campaign-links.js --check). */
window.SWINGFIT_ANALYTICS = {
  provider: "goatcounter",
  endpoint: "https://swingfit.goatcounter.com/count",
  campaigns: {
    swingfit_prelaunch: [
      "instagram/organic_social/bio",
      "instagram/organic_social/story_launch",
      "facebook/organic_social/page_launch",
      "facebook/organic_social/personal_launch",
      "facebook/organic_social/suncity_members",
      "whatsapp/community/suncity_members",
      "partner/referral/coach_referral",
      "meta/paid_social/transformation_a",
      "meta/paid_social/app_demo_b",
      "instagram/organic_social/story_mtt_01",
      "instagram/organic_social/story_mtt_02",
      "instagram/organic_social/story_mtt_03",
      "instagram/organic_social/story_mtt_04",
      "instagram/organic_social/story_mtt_05",
      "facebook/organic_social/page_mtt_01",
      "facebook/organic_social/page_mtt_02",
      "facebook/organic_social/page_mtt_03",
      "facebook/organic_social/page_mtt_04",
      "facebook/organic_social/page_mtt_05"
    ],
    /* Owner checks of the live site. Reports leave this campaign out. */
    swingfit_test: [
      "owner/test/site_check"
    ]
  }
};
