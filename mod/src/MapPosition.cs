using System;
using System.Globalization;
using System.Net;
using System.Text;
using System.Threading;
using BepInEx;

// Draft, not yet run in the game. It only reads the state of the game and changes nothing in it.
[BepInPlugin("rwmap_position", "Map Position", "0.1.0")]
public class MapPosition : BaseUnityPlugin
{
    const string Address = "http://127.0.0.1:27186/";
    static readonly string[] Pages = { "https://antonenkoo.github.io", "http://127.0.0.1:8137", "http://localhost:8137" };

    // Written by the game thread, read by the server thread. Strings are replaced whole, so no lock is needed.
    volatile string answer = "{\"playing\":false}";
    HttpListener server;

    void OnEnable()
    {
        On.RainWorldGame.Update += AfterUpdate;
        On.RainWorldGame.ShutDownProcess += AfterShutDown;
        try
        {
            server = new HttpListener();
            server.Prefixes.Add(Address);
            server.Start();
            new Thread(Serve) { IsBackground = true }.Start();
            Logger.LogInfo("Map position is served on " + Address);
        }
        catch (Exception e) { Logger.LogError(e); }
    }

    void OnDisable()
    {
        On.RainWorldGame.Update -= AfterUpdate;
        On.RainWorldGame.ShutDownProcess -= AfterShutDown;
        server?.Close();
    }

    void AfterUpdate(On.RainWorldGame.orig_Update orig, RainWorldGame self)
    {
        orig(self);
        try { answer = Describe(self); }
        catch (Exception) { answer = "{\"playing\":false}"; }
    }

    void AfterShutDown(On.RainWorldGame.orig_ShutDownProcess orig, RainWorldGame self)
    {
        answer = "{\"playing\":false}";
        orig(self);
    }

    static string Describe(RainWorldGame game)
    {
        AbstractCreature player = game.IsStorySession ? game.FirstAlivePlayer : null;
        if (player?.Room == null) return "{\"playing\":false}";
        var text = new StringBuilder("{\"playing\":true,\"slugcat\":\"").Append(Clean(game.StoryCharacter?.value))
            .Append("\",\"room\":\"").Append(Clean(player.Room.name)).Append('"');
        // There is no position while the player is inside a pipe between rooms.
        if (player.realizedCreature?.room != null)
        {
            var at = player.realizedCreature.mainBodyChunk.pos;
            text.Append(",\"x\":").Append(at.x.ToString("0", CultureInfo.InvariantCulture))
                .Append(",\"y\":").Append(at.y.ToString("0", CultureInfo.InvariantCulture));
        }
        return text.Append('}').ToString();
    }

    static string Clean(string s) => (s ?? "").Replace("\\", "").Replace("\"", "");

    void Serve()
    {
        while (server.IsListening)
        {
            try
            {
                HttpListenerContext c = server.GetContext();
                string page = c.Request.Headers["Origin"];
                if (Array.IndexOf(Pages, page) >= 0)
                {
                    c.Response.Headers["Access-Control-Allow-Origin"] = page;
                    c.Response.Headers["Access-Control-Allow-Private-Network"] = "true";
                    c.Response.Headers["Vary"] = "Origin";
                }
                c.Response.ContentType = "application/json";
                byte[] body = Encoding.UTF8.GetBytes(c.Request.HttpMethod == "GET" ? answer : "");
                c.Response.OutputStream.Write(body, 0, body.Length);
                c.Response.Close();
            }
            catch (Exception) { if (server == null || !server.IsListening) return; }
        }
    }
}
