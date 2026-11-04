namespace Skin.Services.Booking;

/// <summary>
/// 預約規則設定（設定驅動，取代舊硬編碼分院 GUID）。
/// DuplicateWindowDaysByBranch：某分院「同診別不可重複預約」的前後天數視窗；
/// 預設 0（同日不可重複）；台中院設 2（前後 2 天內不可重複），由 appsettings 提供。
/// ClosedBranchIds：關閉客戶端線上預約的分院（前台分院列表隱藏 + 時段/醫師查詢回空 + 建立預約擋下）；
/// 只影響客戶端新預約，既有預約的查詢/取消與後台維護照常。2026-11-04 起台中院永久關閉。
/// </summary>
public sealed class BookingOptions
{
    public Dictionary<string, int> DuplicateWindowDaysByBranch { get; set; } = new(StringComparer.OrdinalIgnoreCase);

    public HashSet<Guid> ClosedBranchIds { get; set; } = new();

    public int WindowDaysFor(Guid branchId)
        => DuplicateWindowDaysByBranch.TryGetValue(branchId.ToString(), out var d) ? d : 0;

    public bool IsClosed(Guid branchId) => ClosedBranchIds.Contains(branchId);
}
