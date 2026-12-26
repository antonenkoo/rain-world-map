// A region that a slugcat does not have opens the closest one it does have, first match wins.
var region_fallbacks = {
    OE: ["SB"],
    LC: ["UW", "CL"],
    MS: ["DM", "SL", "LM"],
    DM: ["MS", "SL", "LM"],
    LM: ["SL"],
    SL: ["LM"],
    RM: ["SS", "CL"],
    SS: ["RM", "CL"],
    UG: ["DS"],
    DS: ["UG"],
    CL: ["SH"],
    SH: ["CL"],
    UW: ["CL"],
    HR: ["SB"],
};

function regionForSlugcat(slugcat, wanted) {
    wanted = String(wanted || "").toUpperCase(); // links may be typed by hand
    if (wanted in slugcat.regions) return wanted;
    let found = (region_fallbacks[wanted] || []).find((r) => r in slugcat.regions);
    return found || slugcat.startingRegion;
}
