namespace Domain.Filters;

public class PageFilter
{
    private int _page = 1, _size = 20;
    public int Page { get => _page; set => _page = Math.Max(1, value); }
    public int PageSize { get => _size; set => _size = Math.Clamp(value, 1, 100); }
}
