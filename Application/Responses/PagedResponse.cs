using System.Net;

namespace Application.Responses;

public class PagedResponse<T> : IApiResponse
{
    public HttpStatusCode StatusCode { get; set; } = HttpStatusCode.OK;
    public T? Data { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages { get; set; }
    public int TotalRecords { get; set; }

    public PagedResponse()
    {
    }

    public PagedResponse(T data, int page, int pageSize, int totalRecords)
    {
        Data = data;
        Page = page;
        PageSize = pageSize;
        TotalRecords = totalRecords;
        TotalPages = (int)Math.Ceiling(totalRecords / (double)pageSize);
    }
}
