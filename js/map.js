var loadedCount = 1;
var assistantObjects = new Set(Object.keys(Items.ITEMS)); // object kinds drawn by js/assistant.js
var tospawn = false;
'use strict';
// misc iconography but mostly Creatures

var slugcats = {};
var region_order = [];
var regions = {};

getJsonObject("slugcats.json", function (json) { slugcats = json; }, false);

var html = "";
for (const slugcatName in slugcats) {
    var icon = "72_unknown";
    if (slugcatName in icon_by_name) {
        icon = icon_by_name[slugcatName];
    } else {
        console.log("missing icon for " + slugcatName);
    }
    html += `
<label class="difficulty-btn">
    <input type="radio" class="rw-ui" name="difficulties" aria-label="${Lang.slugcat(slugcatName)}" title="${Lang.slugcat(slugcatName)}" onclick="selectDifficulty('${slugcatName}','${tospawn}');" value="${slugcatName}" autocomplete="off">
    <img src="./resources/icons/${icon}.png">
</label>`;
    document.getElementById('scug-selector').innerHTML = html;
}

function updateRegionList(difficulty, modded) {
    regions = slugcats[difficulty].regions;
    region_order = [];
    for (const key in regions) {
        region_order.push(key);
    }

    var html = "";
    for (var r of region_order) {
        html += `
<label class="region-label">
    <input type="radio" class="region-radio" name="regions" onclick="selectRegion(this.value);" value="${r}"${r == region ? ' checked="checked"' : ''} autocomplete = "off">
    <span class="region-span">${Lang.region(regions[r]).toUpperCase()} (${r})</span>
</label>`;
    }
    document.getElementById('region-select').innerHTML = html;
}

function selectRegion(value) {
    let newmodded = false; // document.getElementById('modded-ckb').checked; // TODO modded slugcats and regions
    if (region != value) {
        room = null;
    }
    if (region != value || modded != newmodded) {
        region = value;
        modded = newmodded;
        pushState();
    }
}

function selectDifficulty(n, alt) {
    for (var i = 0; i < document.difficulty.difficulties.length; i++) {
        if (document.difficulty.difficulties[i].value == n) {
            document.difficulty.difficulties[i].checked = true;
        }
    }
    if (difficulty != n) {
        difficulty = n;
        if (alt == true) {
            region = slugcats[difficulty].startingRegion;
            room = slugcats[difficulty].startingRoom;
            
        } else {
            region = loadedRegion;
            if (room != null) {
                if (focusedRoom != null) {
                    room = focusedRoom;
                }
            } else {
                room = null;
            }
        }
        pushState();
    }
}

// Control with poor control options, whodvathot
// layer control with control over the classnames
L.Control.Layers.UnstupidLayer = L.Control.Layers.extend(
    {
        options: {
            collapsed: false,
            containerClass: "",
            sectionClass: "",
            overlaysListClass: "",
            overlayInputClass: "",
            overlayInputDivClass: "",
            overlayInputLabelClass: "",
            hideBaseLayers: true
        },
        _addItem: function (obj) {
            let h = L.Control.Layers.prototype._addItem.call(this, obj);
            h.className = this.options.overlayInputLabelClass;
            h.children[0].className = this.options.overlayInputDivClass;
            h.children[0].children[0].className = this.options.overlayInputClass;
            return h;
        },
        _initLayout: function () {
            L.Control.Layers.prototype._initLayout.call(this);
            this._container.className = this.options.containerClass;
            this._section.className = this.options.sectionClass;
            if (this.options.hideBaseLayers) {
                this._baseLayersList.style.display = "none";
                this._layersLink.style.display = "none";
            }
            this._overlaysList.className = this.options.overlaysListClass;
        },
        expand: function () { }
    }
);

// Dynamic navigation
var dynamicNavigation; // Stupid browsers
if ('pushState' in window.history) {
    dynamicNavigation = true;
}

(function (w) {
    w.URLSearchParams = w.URLSearchParams || function (searchString) {
        //w.URLSearchParamsAlt = function (searchString) {
        var self = this;
        self.searchString = searchString;
        self.values = {};
        let result;
        let exp = new RegExp('[\?&]([^=]*)=([^&#]*)', 'g');
        while ((result = exp.exec(self.searchString)) != null) {
            console.log(result);
            self.values[result[1]] = decodeURI(result[2]);
        }
        // todo valueless
        self.get = function (name) { return self.values[name]; };
        self.set = function (name, value) { self.values[name] = value; };
        self.delete = function (name) { delete self.values[name]; };
        self.toString = function () {
            let str;
            for (var name in self.values) {
                if (str) str += '&'; else str = '';
                str += name + '=' + self.values[name];
            }
            if (!str) return '';
            return '?' + str;
        };
        return self;
    }
})(window) // URLSearchParams Polyfill-ish

// Params, navigation, state
var params = new URLSearchParams(document.location.search);
var region;
var modded;
var difficulty;
var room;
var collectable;
var decorative;
var mechanical;
function pushState(noNavigation) {
    let changes = false;
    let modded_param = params.get("modded") == 'on';
    let difficulty_param = params.get("slugcat");
    let region_param = params.get("region");
    let room_param = params.get("room");

    params.delete("modded");
    params.delete("slugcat");
    params.delete("region");
    params.delete("room");

    if (modded)
        params.set("modded", "on");
    params.set("slugcat", difficulty);
    params.set("region", region);
    if (room)
        params.set("room", room);

    if (modded != modded_param || difficulty != difficulty_param || region != region_param || room != room_param) {
        // actually changed anything
        let newstr = params.toString();
        if (dynamicNavigation) {
            window.history.pushState(null, '', window.location.pathname + '?' + newstr);
        } else if (!noNavigation) document.location.search = newstr;
        if (!noNavigation) newState();
    }
}
function newState() {
    //console.log("newState");
    params = new URLSearchParams(document.location.search);
    region = params.get("region");
    difficulty = params.get("slugcat");
    if (region == null || difficulty == null) {
        window.location.href = "index.html";
        return;
    }
    modded = params.get("modded") == 'on';
    room = params.get("room");
    updateRegionList(difficulty, modded);
    loadRegion(difficulty, region, modded);
    selectDifficulty(difficulty);
}

window.onpopstate = newState;
window.onload = newState;

// Room hover & select stuff
var hilightedRoom;
function hilightRoom(e) {
    if (e.target) e = e.target;
    resetHilight();
    hilightedRoom = e;
    if (map.getZoom() < 0 && hilightedRoom != focusedRoom) {
        e.setStyle({
            fillOpacity: 0.2
        });
    }
}

function updateHilight() {
    if (hilightedRoom == null) return;
    if (map.getZoom() < 0 && hilightedRoom != focusedRoom) {
        hilightedRoom.setStyle({
            fillOpacity: 0.2
        });
    } else {
        hilightedRoom.setStyle({
            fillOpacity: 0
        });
    }
}

function resetHilight() {
    if (hilightedRoom == null) return;
    hilightedRoom.setStyle({
        fillOpacity: 0
    });
    hilightedRoom = null;
}

var focusedRoom;
function focusRoom(e) {
    if (e.target) e = e.target;
    if (e != focusedRoom && focusedRoom) focusedRoom.setStyle(
        {
            weight: 0
        });
    focusedRoom = e;
    console.log(focusedRoom.feature.properties.name + " focused")
    map.fitBounds(e.getBounds(), barPadding(68, 8, 132, 8)); // the room card is above the buttons
    updateHilight(); // might not move
    focusedRoom.setStyle(
        {
            weight: 6
        });

    room = e.feature.properties.name;
    pushState();
}

function updateFocus() {
    if (focusedRoom == null) return;
    if (!map.getBounds().overlaps(focusedRoom.getBounds())) {
        resetFocus();
    }
}

function resetFocus() {
    if (focusedRoom == null) return;
    console.log(focusedRoom.feature.properties.name + " no longer focused")
    focusedRoom.setStyle(
        {
            weight: 0
        });
    focusedRoom = null;

    room = null;
    pushState(true); // no navigation so no zoom change
}

// Small screens have a search bar at the top and buttons at the bottom, see js/mobile.js. The same condition is in assistant.css.
var smallScreen = window.matchMedia('(max-width: 900px), (max-height: 500px) and (pointer: coarse)');
// Keeps the shown place clear of the bars. On a very low screen the bars get less, so that the map keeps some room.
function barPadding(top, right, bottom, left) {
    if (!smallScreen.matches) return {};
    const size = map.getSize(), y = Math.min(1, size.y * 0.7 / (top + bottom)), x = Math.min(1, size.x * 0.7 / (left + right));
    return { paddingTopLeft: [left * x, top * y], paddingBottomRight: [right * x, bottom * y] };
}
// The whole region on a small screen, the usual start point on a large one
function homeView() {
    if (smallScreen.matches && roomsLayer) map.fitBounds(roomsLayer.getBounds(), { ...barPadding(68, 8, 68, 8), animate: false });
    else map.setView([0, 0], -5, { animate: false }); // an animation would end after a later setView and undo it
}

// Map
var map = L.map('mapid', {
    minZoom: -7,
    maxZoom: 3, // 8x
    crs: L.CRS.Simple,
    zoomControl: false,
    zoomSnap: smallScreen.matches ? 0.5 : 1, // a region rarely fits a phone at a whole step
    attributionControl: false, // the authors are named on index.html
});
map.setView([0, 0], -5);

// Events
map.on('click', function (e) { if (e.originalEvent.target == map._container) resetFocus(); });
// remove room highlight on maxed zoom
map.on('zoomend', updateHilight);
map.on('moveend', updateFocus);
L.Tooltip.include({
    setOpacity: function (o) { } // fuck you, don't style my elements unless I tell you to.
});
// on Room Names view, prevent hover popups from displaying
map.on('overlayadd', function (e) {
    if (e.layer == roomNames) {
        document.getElementById('hoverlabels').sheet.cssRules[0].style.display = 'none';
    }
});
map.on('overlayremove', function (e) {
    if (e.layer == roomNames) {
        document.getElementById('hoverlabels').sheet.cssRules[0].style.removeProperty("display");
    }
});

// Overlay control
var overlays = new L.Control.Layers.UnstupidLayer(null, null, {
    overlayInputClass: "rw-ui",
    overlayInputLabelClass: "overlay-label",
    overlaysListClass: "layer-list",
});
overlays.addTo(map);
document.getElementById('layer-content').appendChild(overlays.getContainer());

// New additions
var placedObjectsLayer;
var tileNodesLayer;
var roomTagsLayer;
var batMigrationBlockagesLayer;
// Settings?
var standard = true;
var collectable = true;
var decorative = true;
var mechanical = true;
// Region stuff
var tileLayer;
var roomsLayer;
var roomNames;
var lastRoomFocused;
var connectionsLayer;
var geometryLayer;
var densLayer;
var loadedDifficulty = null;
var loadedRegion = null;
var loadedModded = {};
function loadRegion(pdifficulty, pregion, pmodded) {
    pregion = regionForSlugcat(slugcats[pdifficulty], pregion);
    region = pregion;
    if (loadedDifficulty == pdifficulty && loadedRegion == pregion && loadedModded == pmodded) {
        // Region isn't changing, double-check focused room
        let foundRoom = false;
        if (room != null && roomsLayer != null) {
            for (let l of roomsLayer.getLayers()) {
                if (l.feature.properties.name == room) {
                    //map.fitBounds(l.getBounds());
                    focusRoom(l);
                    foundRoom = true;
                    break;
                }
            }
        }
        if (!foundRoom) {
            console.log("newState err");
            resetFocus();
            homeView();
        }
        document.dispatchEvent(new Event('regionkept')); // nothing to load
        return;
    }
    modded = pmodded;

    console.log("Loading: region {" + region + "} on slugcat {" + pdifficulty + "}, modded {" + modded + "}");
    
    var region_url = region.toLowerCase();
    var roompath = `${slugcat_url[pdifficulty]}/${region_url}`;
    getJsonObject(`${roompath}/region.json`, function (json) {
        if (region != pregion || difficulty != pdifficulty) return; // too late: something else was chosen meanwhile
        var roomjson = json;
        if ('copyingrooms' in json) {
            getJsonObject(`${slugcat_url[json['copyingrooms']]}/${region_url}/region.json`, function (copyjson) {
                roomjson = copyjson;
                roompath = `${slugcat_url[json['copyingrooms']]}/${region_url}`;
            }, false);
        }

        // Background color
        map.getContainer().style.backgroundColor = 'rgb(' + json["bgcolor"].join(',') + ')'; // I hate this with passion, but such is the way of the CSS

        // Tileset layer
        if (tileLayer != null) map.removeLayer(tileLayer);
        tileLayer = L.tileLayer(`${roompath}/{z}/{x}_{y}.png`, {
            minZoom: -7,
            maxZoom: 3,
            maxNativeZoom: 0, // important, stop requesting tiles at this point
        });
        tileLayer.addTo(map);

        // Room features and name popups
        let hadNames = map.hasLayer(roomNames) || loadedRegion == null;
        if (roomNames != null) {
            overlays.removeLayer(roomNames);
            map.removeLayer(roomNames);
        }
        let hadRooms = map.hasLayer(roomsLayer) || loadedRegion == null;
        if (roomsLayer != null) {
            overlays.removeLayer(roomsLayer);
            map.removeLayer(roomsLayer);
        }
        roomNames = L.layerGroup();
        roomsLayer = L.geoJSON(roomjson["room_features"], {
            style: {
                weight: 0,
                color: 'rgb(' + json["highlightcolor"].join(',') + ')',
                fillOpacity: 0
            },
            onEachFeature: function (feature, layer) {
                // Room focus stuff
                layer.on({
                    mouseover: hilightRoom,
                    mouseout: resetHilight,
                    click: focusRoom,
                    tooltipopen: function (e) {
                        e.tooltip.setLatLng(L.latLng([].concat(e.target.feature.properties.popupcoords).reverse()));
                        e.tooltip.getElement().style.removeProperty('opacity'); // 'defaults' amirite
                    },
                });

                L.tooltip({ direction: "center", offset: [0, -14], permanent: true, className: "rw-text room-labels" }, layer).setContent(feature.properties.name).setLatLng(L.latLng([].concat(feature.properties.popupcoords).reverse())).addTo(roomNames);

                layer.bindTooltip(feature.properties.name, { direction: "center", offset: [0, -14], interactive: true, className: "rw-text room-labels hover-label" });
            }
        });
        if (hadRooms) roomsLayer.addTo(map);
        overlays.addOverlay(roomsLayer, Lang.tr('Комнаты', 'Rooms'));
        if (hadNames) roomNames.addTo(map);
        overlays.addOverlay(roomNames, Lang.tr('Названия', 'Names'));;

        // Connections
        let hadConnections = map.hasLayer(connectionsLayer) || loadedRegion == null;
        if (connectionsLayer != null) {
            overlays.removeLayer(connectionsLayer);
            map.removeLayer(connectionsLayer);
        }
        connectionsLayer = new L.BezierGeoJSON(roomjson["connection_features"], {
            color: 'rgba(' + json["shortcutcolor"].join(',') + ',0.72)', // so the white looks better
            weight: 2,
            lineCap: "butt", // hehe
            dashArray: "5 8",
            interactive: false,
        });
        if (hadConnections) connectionsLayer.addTo(map);
        overlays.addOverlay(connectionsLayer, Lang.tr('Переходы', 'Passages'));

        // Geometry
        let hadGeometry = map.hasLayer(geometryLayer) || loadedRegion == null;
        if (geometryLayer != null) {
            overlays.removeLayer(geometryLayer);
            map.removeLayer(geometryLayer);
        }
        geometryLayer = L.geoJSON(roomjson["geo_features"], {
            interactive: false,
            color: 'rgb(' + json["geocolor"].join(',') + ')',
            weight: 2,
            lineCap: "butt", // im easily entertained
            lineJoin: "miter",
        });
        if (hadGeometry) geometryLayer.addTo(map);
        overlays.addOverlay(geometryLayer, Lang.tr('Контуры', 'Outlines'));

        // Creatures
        let hadCreatures = map.hasLayer(densLayer) || loadedRegion == null;
        if (densLayer != null) {
            overlays.removeLayer(densLayer);
            map.removeLayer(densLayer);
        }
        densLayer = L.geoJSON(json["creatures_features"], {
            pointToLayer: function (feature, latlng) {
                // Creatures are organized by dens, dens list spawns in it, flexbox stacks them visually on the den location, filter classes control visib
                let divhtml = "";
                for (let creature of feature.properties.creatures) {
                    let creature_filter = " creature-filter";
                    if (creature.is_lineage) {
                        // lineages are vertical stacks
                        divhtml += '<div class="creature-entry ' + creature_filter + '">';
                        for (let i = 0; i < creature.lineage.length; i++) {
                            var icon = "72_unknown";
                            if (creature.lineage[i] in icon_by_name) {
                                icon = icon_by_name[creature.lineage[i]];
                            } else {
                                console.log("missing icon for " + creature.lineage[i]);
                            }
                            var tooltip = "";
                            var attribute = "";
                            if (creature.attributes[i] != null) {
                                if (creature.precycle) {
                                    attribute += "PreCycle";
                                    //tooltip += "Pre-Cycle";
                                }
                                if (creature.ignorecycle) {
                                    attribute += "IgnoreCycle";
                                    //tooltip += "Ignore Cycle";
                                }
                                if (creature.night) {
                                    attribute += "Night";
                                    //tooltip += "Night";
                                }
                                if (creature.tentacleimmune) {
                                    attribute += "TentacleImmune";
                                    //tooltip += "Tentacle Immune";
                                }
                                if (creature.lavasafe) {
                                    attribute += "LavaSafe";
                                    //tooltip += "Lava Safe";
                                }
                                if (creature.voidsea) {
                                    attribute += "VoidSea";
                                    //tooltip += "Void Sea";
                                }
                                if (creature.winter) {
                                    attribute += "Winter";
                                    //tooltip += "Winter";
                                }
                                if (creature.alternateform) {
                                    if (creature.creature == "Small Centipede" || creature.creature == "SmallCentipede" || creature.creature == "Centipede Small") {
                                        icon = "Infant_Centipede_AlternateForm_icon";
                                    }
                                    tooltip += Lang.tr('Другой вид', 'Alternate Form');
                                    //attribute += "AlternateForm";
                                }
                                if (creature.mean) {
                                    tooltip += Lang.tr('Злость:', 'Mean:') + creature.mean;
                                }
                                if (creature.number) {
                                    tooltip += Lang.tr('Число:', 'Number:') + creature.number;
                                }
                                if (creature.seed) {
                                    tooltip += Lang.tr('Сид:', 'Seed:') + creature.seed;
                                }
                            }
                            if (attribute == "") {
                                divhtml += `<div class="lineage-entry">
                                        <img class="creature-image" src="./resources/icons/${icon}.png"/>
                                        <div class="creature-label">${Math.trunc(Number.parseFloat(creature.lineage_probs[i]) * 100)}%</div>
                                        <div class="creature-tooltip">${tooltip}</div>
                                        </div>`;
                            } else {
                                divhtml += `<div class="lineage-entry">
                                        <img class="creature-image" src="./resources/icons/${icon}.png"/>
                                        <div class="creature-label">${Math.trunc(Number.parseFloat(creature.lineage_probs[i]) * 100)}%</div>
                                        <img class="icon-attribute" src="./resources/icons/${attribute}_icon.png"/>
                                        <div class="creature-tooltip">${tooltip}</div>
                                        </div>`;
                            }
                        }
                        divhtml += '</div>';
                    } else {
                        var icon = "72_unknown";
                        if (creature.creature in icon_by_name) {
                            icon = icon_by_name[creature.creature];
                        } else {
                            console.log("missing icon for " + creature.creature);
                        }
                        var tooltip = "";
                        var attribute = "";
                        if (creature.precycle) {
                            attribute += "PreCycle";
                            //tooltip += "Pre-Cycle";
                        }
                        if (creature.ignorecycle) {
                            attribute += "IgnoreCycle";
                            //tooltip += "Ignore Cycle";
                        }
                        if (creature.night) {
                            attribute += "Night";
                            //tooltip += "Night";
                        }
                        if (creature.tentacleimmune) {
                            attribute += "TentacleImmune";
                            //tooltip += "Tentacle Immune";
                        }
                        if (creature.lavasafe) {
                            attribute += "LavaSafe";
                            //tooltip += "Lava Safe";
                        }
                        if (creature.voidsea) {
                            attribute += "VoidSea";
                            //tooltip += "Void Sea";
                        }
                        if (creature.winter) {
                            attribute += "Winter";
                            //tooltip += "Winter";
                        }
                        if (creature.alternateform) {
                            if (creature.creature == "Small Centipede" || creature.creature == "SmallCentipede" || creature.creature == "Centipede Small") {
                                icon = "Infant_Centipede_AlternateForm_icon";
                            }
                            else {
                                tooltip += Lang.tr('Другой вид', 'Alternate Form');
                            }
                            attribute += "AlternateForm";
                        }
                        if (creature.mean) {
                            tooltip += Lang.tr('Злость:', 'Mean:') + creature.mean;
                        }
                        if (creature.number) {
                            tooltip += Lang.tr('Число:', 'Number:') + creature.number;
                        }
                        if (creature.seed) {
                            tooltip += Lang.tr('Сид:', 'Seed:') + creature.seed;
                        }
                        if (attribute == "") {
                            divhtml += `<div class="creature-entry${creature_filter}">
                                    <img class="creature-image" src="./resources/icons/${icon}.png"/>
                                    <div class="creature-label">x${creature.amount}</div>
                                    <div class="creature-tooltip">${tooltip}</div>
                                    </div>`;
                        } else {
                            divhtml += `<div class="creature-entry${creature_filter}">
                                    <img class="creature-image" src="./resources/icons/${icon}.png"/>
                                    <div class="creature-label">x${creature.amount}</div>
                                    <img class="creature-attribute" src="./resources/icons/${attribute}_icon.png"/>
                                    </div>`;
                        }
                    }
                }
                return L.marker(latlng, {
                    icon: L.divIcon({
                        className: 'creature-divs',
                        html: divhtml,
                    }),
                    interactive: false,
                });
            },
        });
        if (hadCreatures) densLayer.addTo(map);
        overlays.addOverlay(densLayer, Lang.tr('Существа', 'Creatures'));

        // Placed Objects
        let hadPlacedObjects = map.hasLayer(placedObjectsLayer) || loadedRegion == null;
        if (placedObjectsLayer != null) {
            overlays.removeLayer(placedObjectsLayer);
            map.removeLayer(placedObjectsLayer);
        }
        placedObjectsLayer = L.geoJSON(json["placedobject_features"], {
                filter: (feature) => !assistantObjects.has(feature.properties.object),
            pointToLayer: function (feature, latlng) {
                let objecthtml = "";
                let object_filter = " object-filter";
                let object = feature.properties.object;
                let data = feature.properties.data;
                // console.log(feature);
                let tooltip = "";
                let attribute = "";
                let icon = "72_unknown";
                // handles objects that are not filtered, and objects that are filtered, which are either exempt from or hidden by such filter
                if (feature.properties.filterToPlayers != null) {
                    let slugcatFilter = feature.properties.filterToPlayers.join(", ").toLowerCase();
                    let objectRoom = feature.properties.room;
                    if (!slugcatFilter.includes(difficulty)) {
                        console.log(difficulty + " / " + objectRoom + " / " + object + "; is exempt from the current filter");
                    } else {
                        console.log(difficulty + " / " + objectRoom + " / " + object + "; is hidden by a filter");
                    }
                } else {
                    //console.log(difficulty + " / " + feature.properties.room + " / " + object + "; doesn't have a filterToPlayers attribute");
                }
                // for objects either outside of a filter, or those inside a filter and currently exempt from the rules of said filter
                if (feature.properties.filterToPlayers == null || (feature.properties.filterToPlayers != null && !(feature.properties.filterToPlayers.join(", ").toLowerCase()).includes(difficulty))) {
                    if (object in standard_placed_object_icons) {
                        if (standard) {
                            icon = standard_placed_object_icons[object];
                        } else {
                            icon = "null_icon";
                            object_filter = "";
                        }
                    } else if (object in token_icons) {
                        // this is the native filter property for tokens
                        let hiddenSlugcats = feature.properties.data.availableToPlayers.join(", ").toLowerCase();
                        if (!hiddenSlugcats.includes(difficulty)) {
                            if (collectable) {
                                // WhiteToken (Broadcasts)
                                if (object == "WhiteToken") {
                                    if (difficulty != "spear") {
                                        icon = "null_icon";
                                    } else if (data.tokenString != null) {
                                        if (data.tokenString != "") {
                                            tooltip = data.tokenString;
                                            if (data.tokenString in broadcast_icons) {
                                                icon = broadcast_icons[data.tokenString];
                                                console.log("Showing " + object + " - " + data.tokenString + " Due to Availability: " + hiddenSlugcats + " | current difficulty: " + difficulty);
                                            } else {
                                                console.log("missing broadcast icon for " + data.tokenString);
                                            }
                                        } else {
                                            console.log("empty tokenString for " + object);
                                        }
                                    } else {
                                        console.log("null tokenString for " + object);
                                    }
                                    // RedToken, GoldToken, DevToken, GreenToken, and BlueToken
                                } else if (object != "WhiteToken" && data.tokenString != null) {
                                    icon = token_icons[object];
                                    if (data.tokenString != "") {
                                        tooltip = data.tokenString;
                                        console.log("Showing " + object + " - " + data.tokenString + " Due to Availability: " + hiddenSlugcats + " current difficulty: " + difficulty);
                                        /* RedToken's just use region acronyms and GoldToken's use that plus subregion strings for multiple tokens in one region:
                                        (CC (gutter) and SB (filter), plus that one DevToken in MS with the "Default" tokenString */
                                        if (object == "BlueToken" || object == "GreenToken") {
                                            if (data.tokenString in icon_by_name && (data.tokenString != "CicadaA" && data.tokenString != "BigNeedleWorm" && data.tokenString != "DataPearl")) {
                                                attribute = icon_by_name[data.tokenString];
                                            } else if (data.tokenString in standard_placed_object_icons) {
                                                attribute = standard_placed_object_icons[data.tokenString];
                                            } else if (data.tokenString == "CicadaA") {
                                                attribute = "Squidcadas_icon";
                                                tooltip = "Cicada A & B";
                                            } else if (data.tokenString == "BigNeedleWorm") {
                                                attribute = "NoodleFlies_icon";
                                                tooltip = "Big & Small NeedleWorm";
                                            } else if (data.tokenString == "DataPearl") {
                                                attribute = "Pearl_misc_icon";
                                            } else {
                                                console.log("missing token item icon for " + data.tokenString);
                                            }
                                        } else {
                                            console.log("no need for an attribute icon for red, gold, or dev tokens: " + data.tokenString);
                                        }
                                    } else {
                                        console.log("empty tokenString for " + object);
                                    }
                                } else {
                                    console.log("null tokenString for " + object);
                                }
                            } else {
                                icon = "null_icon";
                                object_filter = "";
                            }
                        } else {
                            console.log("Hiding " + object + " Due to Availability: " + hiddenSlugcats + " current difficulty: " + difficulty);
                            icon = "null_icon";
                            object_filter = "";
                        }
                    } else if (object in pearl_icons) {
                        if (collectable) {
                            icon = pearl_icons[object];
                            if (data.pearlType != null) {
                                if (data.pearlType != "") {
                                    /* Generic Pearls are abundant and we don't need 15 thousand "Misc" strings,
                                    and broadcast pearls are plenty identifiable with their pink icons and specific placements */
                                    if (data.pearlType != "Misc" && data.pearlType != "BroadcastMisc") {
                                        tooltip = data.pearlType;
                                    }
                                    if (data.pearlType in pearl_icons) {
                                        icon = pearl_icons[data.pearlType];
                                    } else {
                                        console.log("missing pearlType icon for " + data.pearlType);
                                    }
                                } else {
                                    console.log("empty pearlType for " + object);
                                }
                            } else {
                                console.log("null pearlType for " + object);
                            }
                        } else {
                            icon = "null_icon";
                            object_filter = "";
                        }
                    } else if (object in decorative_placed_object_icons) {
                        if (decorative) {
                            icon = decorative_placed_object_icons[object];
                        } else {
                            icon = "null_icon";
                            object_filter = "";
                        }
                    } else if (object in mechanical_placed_object_icons) {
                        if (mechanical) {
                            icon = mechanical_placed_object_icons[object];
                        } else {
                            icon = "null_icon";
                            object_filter = "";
                        }
                    } else {
                        console.log("missing icon for " + object);
                        icon = "null_icon";
                        object_filter = "";
                        objecthtml += ``;
                    }

                    if (attribute != "") {
                        objecthtml += `<div class="object-entry${object_filter}">
                                    <img class="object-image" src="./resources/icons/${icon}.png"/>
                                    <img class="icon-attribute" src="./resources/icons/${attribute}.png"/>
                                    <div class="object-tooltip">${tooltip}</div>
                                    </div>`;
                    } else if (icon != "null_icon") {
                        objecthtml += `<div class="object-entry${object_filter}">
                                    <img class="object-image" src="./resources/icons/${icon}.png"/>
                                    <div class="object-tooltip">${tooltip}</div>
                                    </div>`;
                    }
                }

                return L.marker(latlng, {
                    icon: L.divIcon({
                        className: 'object-divs',
                        html: objecthtml,
                    }),
                    interactive: false,
                });
            },
        });
        if (hadPlacedObjects) placedObjectsLayer.addTo(map);
        overlays.addOverlay(placedObjectsLayer, Lang.tr('Декор и техническое', 'Decor and technical'));

        // Tile Nodes
        let hadTileNodes = map.hasLayer(tileNodesLayer) || loadedRegion == null;
        if (tileNodesLayer != null) {
            overlays.removeLayer(tileNodesLayer);
            map.removeLayer(tileNodesLayer);
        }
        tileNodesLayer = L.geoJSON(json["tilenode_features"], {
            pointToLayer: function (feature, latlng) {
                let tilenodehtml = "";
                let tilenode_filter = " tilenode-filter";
                let roomtile = feature.properties.roomtile
                let shortcut = roomtile.shortcut;
                var icon = "";
                if (shortcut in icon_by_name) {
                    icon = icon_by_name[shortcut];
                } else if (roomtile.garbagehole != null && roomtile.garbagehole) {
                    icon = "Garbage_Worm_icon";
                } else if (roomtile.wormgrass != null && roomtile.wormgrass) {
                    icon = "Worm_Grass_icon";
                } else if (roomtile.waterfall != null && roomtile.waterfall) {
                    icon = "Waterfall_icon";
                } else if (roomtile.hivetile != null && roomtile.hivetile) {
                    icon = "Batfly_Hive_icon";
                } else if (shortcut != null) {
                    if (shortcut == "DeadEnd") {
                        icon = "Shortcut_Dead_End_icon";
                    } else if (shortcut == "Normal") {
                    } else if (shortcut == "RoomExit") {
                        icon = "Shortcut_Room_Exit_icon";
                    } else if (shortcut == "CreatureHole") {
                        icon = "Shortcut_Creature_Hole_icon";
                    } else if (shortcut == "NPCTransportation") {
                        icon = "Shortcut_NPC_Transportation_icon";
                    } else if (shortcut == "RegionTransportation") {
                        icon = "Shortcut_Region_Transportation_icon";
                    } else {
                        console.log("missing shortcut node icon for " + shortcut);
                    }
                } else {
                    console.log("missing tile node icon for " + roomtile);
                }

                tilenodehtml += `<div class="tilenode-entry${tilenode_filter}">
                            <img class="tilenode-image" src="./resources/icons/${icon}.png"/>
                            <div class="tilenode-label"></div>
                            </div>`;
                return L.marker(latlng, {
                    icon: L.divIcon({
                        className: 'tilenode-divs',
                        html: tilenodehtml,
                    }),
                    interactive: false,
                });
            },
        });
        if (hadTileNodes) tileNodesLayer.addTo(map);
        overlays.addOverlay(tileNodesLayer, Lang.tr('Проходы и норы', 'Pipes and dens'));

        // Room Tags
        let hadRoomTags = map.hasLayer(roomTagsLayer) || loadedRegion == null;
        if (roomTagsLayer != null) {
            overlays.removeLayer(roomTagsLayer);
            map.removeLayer(roomTagsLayer);
        }
        roomTagsLayer = L.geoJSON(json["roomtag_features"], {
            pointToLayer: function (feature, latlng) {
                let roomtag_filter = " roomtag-filter";
                let taghtml = "";
                let roomtag = feature.properties;
                var icon = "72_unknown";
                if (roomtag.tag in icon_by_name) {
                    icon = icon_by_name[roomtag.tag.toLowerCase()];
                } else {
                    console.log("missing room tag icon for " + roomtag.tag);
                }
                var tooltip = "";
                if (roomtag.tag == "SHELTER") {
                    tooltip = Lang.tr('Убежище', 'Shelter');
                    icon = "Shelter_icon";
                }
                if (roomtag.tag == "ANCIENTSHELTER") {
                    tooltip = Lang.tr('Древнее убежище', 'Ancient Shelter');
                    icon = "AncientShelter_icon";
                }
                if (roomtag.tag == "GATE") {
                    tooltip = Lang.tr('Ворота', 'Gate');
                    icon = "Gate_icon";
                }
                if (roomtag.tag == "SWARMROOM") {
                    tooltip = Lang.tr('Комната роя', 'Swarm Room');
                    icon = "SwarmRoom_icon";
                }
                if (roomtag.tag == "PERF_HEAVY") {
                    tooltip = Lang.tr('Тяжёлая для игры', 'Performance Heavy');
                    icon = "Perf_Heavy_icon";
                }
                if (roomtag.tag == "SCAVOUTPOST") {
                    tooltip = Lang.tr('Застава мусорщиков', 'Scavenger Toll');
                    icon = "ScavOutpost_icon";
                }
                if (roomtag.tag == "SCAVTRADER") {
                    tooltip = Lang.tr('Торговец мусорщиков', 'Scavenger Merchant');
                    icon = "ScavTrader_icon";
                }
                if (roomtag.tag == "NOTRACKERS") {
                    tooltip = Lang.tr('Без отслеживания', 'No Trackers');
                    icon = "NoTrackers_icon";
                }
                if (roomtag.tag == "ARENA") {
                    tooltip = Lang.tr('Арена', 'Arena');
                    icon = "Arena_icon";
                }
                taghtml += `<div class="roomtag-entry${roomtag_filter}">
                            <img class="roomtag-image" src="./resources/icons/${icon}.png"/>
                            <div class="roomtag-label"></div>
                            <div class="roomtag-tooltip">${tooltip}</div>
                            </div>`;
                return L.marker(latlng, {
                    icon: L.divIcon({
                        className: 'roomtag-divs',
                        html: taghtml,
                    }),
                    interactive: false,
                });
            },
        });
        if (hadRoomTags) roomTagsLayer.addTo(map);
        overlays.addOverlay(roomTagsLayer, Lang.tr('Метки комнат', 'Room tags'));

        // Bat Migration Blockages
        let hadBatMigration = map.hasLayer(batMigrationBlockagesLayer) || loadedRegion == null;
        if (batMigrationBlockagesLayer != null) {
            overlays.removeLayer(batMigrationBlockagesLayer);
            map.removeLayer(batMigrationBlockagesLayer);
        }
        batMigrationBlockagesLayer = L.geoJSON(json["batmigrationblockages_features"], {
            pointToLayer: function (feature, latlng) {
                let bathtml = "";
                let batblockage_filter = " batblockage-filter";
                var icon = "";
                icon = "Batfly_icon";
                bathtml += `<div class="batblockage-entry${batblockage_filter}">
                            <img class="batblockage-image" src="./resources/icons/${icon}.png"/>
                            <div class="batblockage-label">${Lang.tr('Мыши дальше не летят', 'Bat Migration Blockage')}</div>
                            <div class="batblockage-tooltip"></div>
                            </div>`;
                return L.marker(latlng, {
                    icon: L.divIcon({
                        className: 'batblockage-divs',
                        html: bathtml,
                    }),
                    interactive: false,
                });
            },
        });
        if (hadBatMigration) batMigrationBlockagesLayer.addTo(map);
        overlays.addOverlay(batMigrationBlockagesLayer, Lang.tr('Границы летучих мышей', 'Batfly borders'));

        // Zoom to room on rooms loaded
        let foundRoom = false;
        if (room != null && roomsLayer != null) {
            for (let l of roomsLayer.getLayers()) {
                if (l.feature.properties.name == room) {
                    //map.fitBounds(l.getBounds());
                    focusRoom(l);
                    foundRoom = true;
                    break;
                }
            }
        }
        if (!foundRoom) {
            if (room != null) {
                room = null;
                pushState();
            }
            console.log(`regionLoad err coming from ${loadedDifficulty} to ${pdifficulty}, layers len = ${roomsLayer.getLayers().length}`);
            resetFocus();
            homeView();
        }

        loadedDifficulty = pdifficulty;
        loadedRegion = pregion;
        loadedModded = pmodded;
        // Don't enable certain layers when loaded for the first time
        if (loadedCount == 1) {
            map.removeLayer(placedObjectsLayer);
            map.removeLayer(tileNodesLayer);
            map.removeLayer(roomTagsLayer);
            map.removeLayer(batMigrationBlockagesLayer);
            console.log("Map has been loaded for the first time; not showing Placed Objects, Tile Nodes, Room Tags, or Bat Migration Blockages")
        };
        console.log("A total of " + loadedCount + " regions have been loaded");
        loadedCount += 1;
        document.dispatchEvent(new Event('regionloaded'));
    }, true, () => { if (region == pregion && difficulty == pdifficulty) document.dispatchEvent(new Event('regionfailed')); });
}
