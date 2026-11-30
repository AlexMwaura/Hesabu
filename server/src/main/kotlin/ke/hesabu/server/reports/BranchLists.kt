package ke.hesabu.server.reports

import org.springframework.jdbc.core.simple.JdbcClient
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.ZoneId
import java.util.UUID

data class DeniCustomer(
    val id: UUID,
    val name: String,
    val phone: String?,
    val balanceCents: Long,
    val creditLimitCents: Long,
    val updatedAt: String,
)

data class SalePayment(val method: String, val amountCents: Long, val mpesaCode: String?, val mpesaStatus: String?)

data class SaleListItem(
    val id: UUID,
    val receiptType: String,
    val tradeInvoiceNo: String,
    val signedAt: String,
    val tillId: String?,
    val cashierName: String?,
    val totalCents: Long,
    val taxCents: Long,
    val payments: List<SalePayment>,
)

/** Row-level lists for the owner dashboard: who owes what, and the day's receipts. */
@Service
class BranchLists(private val jdbc: JdbcClient) {
    private val nairobi = ZoneId.of("Africa/Nairobi")

    fun deni(branchId: UUID): List<DeniCustomer> =
        jdbc.sql(
            """
            SELECT id, name, phone, balance_cents, credit_limit_cents, updated_at FROM customer
            WHERE branch_id = :b ORDER BY balance_cents DESC, name
            """.trimIndent(),
        ).param("b", branchId)
            .query { rs, _ ->
                DeniCustomer(
                    rs.getObject(1, UUID::class.java), rs.getString(2), rs.getString(3), rs.getLong(4), rs.getLong(5),
                    rs.getObject(6, OffsetDateTime::class.java).toString(),
                )
            }.list()

    fun sales(branchId: UUID, date: LocalDate): List<SaleListItem> {
        val from = date.atStartOfDay(nairobi).toOffsetDateTime()
        val to = date.plusDays(1).atStartOfDay(nairobi).toOffsetDateTime()
        val payments = jdbc.sql(
            """
            SELECT t.sale_id, t.method, t.amount_cents, t.mpesa_code, c.status
            FROM sale_tender t JOIN sale s ON s.id = t.sale_id LEFT JOIN mpesa_claim c ON c.code = t.mpesa_code
            WHERE s.branch_id = :b AND s.signed_at >= :from AND s.signed_at < :to ORDER BY t.sale_id, t.seq
            """.trimIndent(),
        ).param("b", branchId).param("from", from).param("to", to)
            .query { rs, _ -> rs.getObject(1, UUID::class.java) to SalePayment(rs.getString(2), rs.getLong(3), rs.getString(4), rs.getString(5)) }
            .list().groupBy({ it.first }, { it.second })

        return jdbc.sql(
            """
            SELECT id, receipt_type, trade_invoice_no, signed_at, till_id, cashier_name, total_cents, tax_cents
            FROM sale WHERE branch_id = :b AND signed_at >= :from AND signed_at < :to ORDER BY signed_at DESC
            """.trimIndent(),
        ).param("b", branchId).param("from", from).param("to", to)
            .query { rs, _ ->
                val id = rs.getObject(1, UUID::class.java)
                SaleListItem(
                    id, rs.getString(2), rs.getString(3), rs.getObject(4, OffsetDateTime::class.java).toString(),
                    rs.getString(5), rs.getString(6), rs.getLong(7), rs.getLong(8), payments[id].orEmpty(),
                )
            }.list()
    }
}
