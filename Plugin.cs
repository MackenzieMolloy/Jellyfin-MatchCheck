using System;
using System.Collections.Generic;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.MatchCheck;

public class PluginConfiguration : BasePluginConfiguration
{
}

public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    public Plugin(IApplicationPaths paths, IXmlSerializer xml)
        : base(paths, xml)
    {
    }

    public override string Name => "Match Check";

    public override Guid Id => Guid.Parse("7c1e4b0a-3f52-4d8e-9a61-2b5c8e0f4d17");

    public override string Description => "Search by file name and see what each file is matched to.";

    public IEnumerable<PluginPageInfo> GetPages()
    {
        var prefix = GetType().Namespace + ".Web.";
        yield return new PluginPageInfo
        {
            Name = "MatchCheck",
            DisplayName = "Match Check",
            EmbeddedResourcePath = prefix + "page.html",
            EnableInMainMenu = true
        };
        yield return new PluginPageInfo { Name = "MatchCheckJs", EmbeddedResourcePath = prefix + "page.js" };
    }
}
