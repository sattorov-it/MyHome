using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using MyHome.Application.Common;

namespace MyHome.Infrastructure.Ai;

public class GeminiOptions
{
    public string ApiKey { get; set; } = "";
    public string Model { get; set; } = "gemini-flash-latest";
    public string BaseUrl { get; set; } = "https://generativelanguage.googleapis.com/";
}

public class GeminiClient(HttpClient http, GeminiOptions options, ILogger<GeminiClient> log) : IAiClient
{
    public bool IsEnabled => options.ApiKey.Length > 0;

    public async Task<string?> AskAsync(string system, string question, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Post, $"v1beta/models/{Uri.EscapeDataString(options.Model)}:generateContent");
        req.Headers.Add("x-goog-api-key", options.ApiKey); // калид дар сарлавҳа, на дар суроға, то ба лог наафтад
        req.Content = JsonContent.Create(new
        {
            systemInstruction = new { parts = new[] { new { text = system } } },
            contents = new[] { new { role = "user", parts = new[] { new { text = question } } } },
            generationConfig = new { responseMimeType = "application/json", temperature = 0.3 }
        });
        try
        {
            using var res = await http.SendAsync(req, ct);
            if (!res.IsSuccessStatusCode) { log.LogWarning("Gemini ҷавоби {Code} дод", (int)res.StatusCode); return null; }
            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
            return doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
        }
        catch (Exception e) when (!ct.IsCancellationRequested && e is HttpRequestException or TaskCanceledException or JsonException or KeyNotFoundException or IndexOutOfRangeException or InvalidOperationException)
        {
            log.LogWarning("Gemini дастрас нест: {Error}", e.GetType().Name); // чат ба режими оддӣ мегузарад
            return null;
        }
    }
}
