import { ReportService } from "../services/reportService"
import { CollectionService } from "../services/collectionService"

jest.mock("../services/collectionService")

const mockedCollectionService = CollectionService as jest.Mocked<typeof CollectionService>

describe("ReportService", () => {
  describe("getMorbidity", () => {
    it("menghitung jumlah diagnosis terbanyak", async () => {
      mockedCollectionService.list.mockResolvedValue([
        { diagnosis: "ISPA" },
        { diagnosis: "ISPA" },
        { diagnosis: "Demam" },
      ] as any)

      const result = await ReportService.getMorbidity(10)
      expect(result[0]).toEqual({ diagnosis: "ISPA", occurrences: 2 })
      expect(result[1]).toEqual({ diagnosis: "Demam", occurrences: 1 })
    })

    it("menggunakan label default jika diagnosis kosong", async () => {
      mockedCollectionService.list.mockResolvedValue([{ diagnosis: "" }] as any)
      const result = await ReportService.getMorbidity(10)
      expect(result[0].diagnosis).toBe("Belum terdiagnosis")
    })
  })

  describe("getFinancials", () => {
    it("menghitung total pendapatan dari semua pembayaran", async () => {
      mockedCollectionService.list.mockImplementation(async (collection: string) => {
        if (collection === "payments") return [{ amount: 100000 }, { amount: 50000 }] as any
        return [] as any
      })

      const result = await ReportService.getFinancials()
      expect(result.totalRevenue).toBe(150000)
    })
  })
})
