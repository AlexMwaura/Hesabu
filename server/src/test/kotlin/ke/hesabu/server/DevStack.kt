package ke.hesabu.server

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres
import ke.hesabu.fake.daraja.FakeDaraja
import ke.hesabu.fake.vscu.FakeVscu
import ke.hesabu.hub.Hub
import org.springframework.http.HttpMethod
import org.springframework.http.HttpStatusCode
import org.springframework.http.MediaType
import org.springframework.web.client.RestClient
import java.io.File
import java.net.ServerSocket
import java.nio.file.Files
import java.util.UUID

/**
 * Runs the whole back end locally with no Docker and no sandbox accounts: embedded Postgres, the cloud
 * server (8080), a hub (8070), the fake VSCU (8088) and the fake Daraja (8089). It then plays one
 * trading day through the hub so the owner dashboard has something to show.
 *
 *   ./gradlew :server:devStack
 *
 * Data lives in memory and temp files; every run starts fresh with new keys.
 */
fun main() {
    val ports = mapOf("server" to 8080, "hub" to 8070, "fake VSCU" to 8088, "fake Daraja" to 8089)
    ports.forEach { (name, port) ->
        require(runCatching { ServerSocket(port).close() }.isSuccess) { "Port $port ($name) is in use; stop whatever is on it first" }
    }

    val pg = EmbeddedPostgres.start()
    FakeDaraja.builder().run("--server.port=8089", "--fake.daraja.stk-delay-ms=300")
    FakeVscu.builder().run("--server.port=8088")
    Server.builder().run(
        "--server.port=8080",
        "--spring.datasource.url=${pg.getJdbcUrl("postgres", "postgres")}",
        "--spring.datasource.username=postgres",
        "--spring.datasource.password=postgres",
        "--hesabu.admin-token=dev-admin-token",
        "--hesabu.daraja.base-url=http://localhost:8089",
        "--hesabu.daraja.public-base-url=http://localhost:8080",
    )

    val seed = DemoDay()
    val hubKey = seed.onboard()
    Hub.builder().run(
        "--server.port=8070",
        "--spring.datasource.url=jdbc:sqlite:${Files.createTempFile("hesabu-dev-hub", ".db")}",
        "--hesabu.hub.branch-code=KWG",
        "--hesabu.hub.trade-name=Duka la Mama Wanjiru",
        "--hesabu.hub.till-token=dev-till-token",
        "--hesabu.hub.cloud.base-url=http://localhost:8080",
        "--hesabu.hub.cloud.hub-key=$hubKey",
        "--hesabu.vscu.base-url=http://localhost:8088",
    )
    seed.trade()

    val keyFile = File("build/dev-owner-key.txt").apply { parentFile.mkdirs(); writeText(seed.ownerKey + "\n") }
    println(
        """

        ===========================================================================
         Hesabu dev stack is running. Ctrl+C to stop.

         Owner key (paste into the dashboard login):
           ${seed.ownerKey}
         (also saved to ${keyFile.absolutePath})

         Server  http://localhost:8080    admin token: dev-admin-token
         Hub     http://localhost:8070    till token:  dev-till-token
         Fakes   VSCU http://localhost:8088, Daraja http://localhost:8089
        ===========================================================================
        """.trimIndent(),
    )
    Runtime.getRuntime().addShutdownHook(Thread { pg.close() })
}

/** Plays a plausible day at a Nairobi duka through the same APIs a till and Safaricom use. */
class DemoDay {
    private val mapper = jacksonObjectMapper()
    private val http = RestClient.builder().defaultStatusHandler(HttpStatusCode::isError) { _, res ->
        error("HTTP ${res.statusCode}: ${res.body.readAllBytes().decodeToString()}")
    }.build()
    lateinit var ownerKey: String
    private lateinit var branchId: String

    private fun call(method: HttpMethod, url: String, body: Any? = null, headers: Map<String, String> = emptyMap()): JsonNode {
        val spec = http.method(method).uri(url).contentType(MediaType.APPLICATION_JSON)
        headers.forEach { (k, v) -> spec.header(k, v) }
        if (body != null) spec.body(mapper.writeValueAsString(body))
        return mapper.readTree(spec.retrieve().body(String::class.java) ?: "{}")
    }

    private fun admin(path: String, body: Any? = null) =
        call(HttpMethod.POST, "http://localhost:8080/api/admin/v1$path", body, mapOf("X-Admin-Token" to "dev-admin-token"))

    private fun owner(path: String, body: Any) =
        call(HttpMethod.PUT, "http://localhost:8080/api/owner/v1$path", body, mapOf("Authorization" to "Bearer $ownerKey"))

    private fun till(method: HttpMethod, path: String, body: Any? = null, tillId: String = "T1") =
        call(method, "http://localhost:8070/api/till/v1$path", body, mapOf("Authorization" to "Bearer dev-till-token", "X-Till-Id" to tillId))

    private fun pays(shillings: Long, shortCode: String = "600111") =
        call(HttpMethod.POST, "http://localhost:8089/_fake/c2b/pay", mapOf("shortCode" to shortCode, "amount" to shillings, "msisdn" to "254712345678"))["transId"].asText()

    /** Creates the business, branch and catalogue. Returns the hub key. */
    fun onboard(): String {
        val business = admin("/businesses", mapOf("name" to "Duka la Mama Wanjiru", "kraPin" to "P051234567X"))
        ownerKey = business["ownerKey"].asText()
        val branch = admin(
            "/businesses/${business["id"].asText()}/branches",
            mapOf(
                "name" to "Kawangware", "code" to "KWG", "mpesaShortCode" to "600111", "stkShortCode" to "174379",
                "stkPasskey" to "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919",
            ),
        )
        branchId = branch["id"].asText()
        admin("/branches/$branchId/c2b/register")
        PRODUCTS.forEach { p ->
            owner(
                "/products/${p.code}",
                mapOf(
                    "itemClassCode" to p.cls, "name" to p.name, "priceCents" to p.price * 100, "taxType" to p.tax,
                    "barcode" to p.barcode, "reorderLevelMilli" to p.reorder * 1000L,
                ),
            )
        }
        return branch["hubKey"].asText()
    }

    fun trade() {
        till(HttpMethod.POST, "/sync")
        till(HttpMethod.POST, "/stock/receipts", mapOf("supplier" to "Naivas wholesale", "lines" to PRODUCTS.map { mapOf("productCode" to it.code, "qty" to it.opening) }))
        val morning = till(HttpMethod.POST, "/shifts", mapOf("cashierId" to "C01", "cashierName" to "Wanjiku", "floatCents" to 200_000))["id"].asText()

        val njeri = till(HttpMethod.POST, "/customers", mapOf("name" to "Mama Njeri", "phone" to "254711000111", "creditLimitCents" to 300_000))["id"].asText()
        val otieno = till(HttpMethod.POST, "/customers", mapOf("name" to "Otieno (fundi)", "phone" to "254722000222", "creditLimitCents" to 150_000))["id"].asText()

        sell(listOf("BREAD" to 2, "MILK" to 2), cash = true)
        sell(listOf("OIL" to 1, "UNGA" to 2), mpesaCode = true)
        sell(listOf("SUGAR" to 2, "TEA" to 1), cash = true)
        sell(listOf("UNGA" to 1, "OIL" to 1, "SOAP" to 2), customer = njeri)
        sell(listOf("RICE" to 2, "OIL" to 1), stkPhone = "254708374149")
        sell(listOf("BREAD" to 1, "MILK" to 3), mpesaCode = true)
        sell(listOf("OIL" to 2), cash = true)
        sell(listOf("SUGAR" to 1, "BREAD" to 1), customer = otieno)
        sell(listOf("SOAP" to 1, "MATCHES" to 5), cash = true)
        // A customer pays 300 to the till and walks out: money with no sale.
        pays(300)
        // Mama Njeri pays down part of her deni in cash.
        till(HttpMethod.POST, "/customers/$njeri/payments", mapOf("amountCents" to 50_000, "method" to "CASH"))

        val report = till(HttpMethod.GET, "/shifts/$morning/report")
        val expected = report["cash"]["expectedCents"].asLong()
        // The drawer is 50 shillings short at handover.
        till(HttpMethod.POST, "/shifts/$morning/close", mapOf("countedCashCents" to expected - 5_000))

        till(HttpMethod.POST, "/shifts", mapOf("cashierId" to "C02", "cashierName" to "Brian", "floatCents" to 200_000), tillId = "T1")
        sell(listOf("UNGA" to 3, "OIL" to 1), mpesaCode = true)
        sell(listOf("MILK" to 2, "BREAD" to 2, "TEA" to 1), cash = true)
        // An M-Pesa sale whose confirmation hasn't arrived yet: shows as pending.
        sell(listOf("RICE" to 1), mpesaCode = true, delayConfirmation = true)
        till(HttpMethod.POST, "/sync")
    }

    private fun sell(
        lines: List<Pair<String, Int>>,
        cash: Boolean = false,
        mpesaCode: Boolean = false,
        stkPhone: String? = null,
        customer: String? = null,
        delayConfirmation: Boolean = false,
    ) {
        val total = lines.sumOf { (code, qty) -> PRODUCTS.first { it.code == code }.price * qty } * 100
        val tender: Map<String, Any?> = when {
            cash -> mapOf("method" to "CASH", "amountCents" to total)
            customer != null -> mapOf("method" to "CREDIT", "amountCents" to total)
            stkPhone != null -> {
                val started = till(HttpMethod.POST, "/mpesa/stk", mapOf("ref" to UUID.randomUUID().toString(), "phone" to stkPhone, "amountCents" to total))
                var status = started
                repeat(30) {
                    if (status["state"].asText() != "WAITING") return@repeat
                    Thread.sleep(100)
                    status = till(HttpMethod.GET, "/mpesa/stk/${started["checkoutRequestId"].asText()}")
                }
                mapOf("method" to "MPESA_STK", "amountCents" to total, "mpesaCode" to status["mpesaCode"].asText(), "checkoutRequestId" to status["checkoutRequestId"].asText())
            }
            mpesaCode && delayConfirmation -> mapOf("method" to "MPESA_CODE", "amountCents" to total, "mpesaCode" to "TX" + UUID.randomUUID().toString().replace("-", "").take(8).uppercase())
            mpesaCode -> mapOf("method" to "MPESA_CODE", "amountCents" to total, "mpesaCode" to pays(total / 100))
            else -> error("no tender")
        }
        till(
            HttpMethod.POST, "/sales",
            mapOf(
                "clientRef" to UUID.randomUUID().toString(), "customerId" to customer,
                "lines" to lines.map { mapOf("productCode" to it.first, "qty" to it.second) }, "tenders" to listOf(tender),
            ),
        )
    }

    private data class P(val code: String, val name: String, val price: Long, val tax: String, val cls: String, val barcode: String?, val opening: Int, val reorder: Int)

    companion object {
        // Tax types are illustrative; check each item's real VAT status before a pilot.
        private val PRODUCTS = listOf(
            P("OIL", "Cooking oil 1L", 350, "B", "5020230601", "6161100000011", 12, 6),
            P("UNGA", "Maize flour 2kg", 210, "C", "5020230602", "6161100000028", 20, 8),
            P("SUGAR", "Sugar 1kg", 180, "B", "5020230603", "6161100000035", 10, 4),
            P("MILK", "Milk 500ml", 65, "A", "5020230604", "6161100000042", 24, 10),
            P("BREAD", "Bread 400g", 70, "B", "5020230605", "6161100000059", 15, 5),
            P("RICE", "Rice 1kg", 220, "B", "5020230606", "6161100000066", 6, 4),
            P("TEA", "Tea leaves 250g", 160, "B", "5020230607", "6161100000073", 8, 3),
            P("SOAP", "Bar soap 800g", 230, "B", "5020230608", "6161100000080", 10, 3),
            P("MATCHES", "Matchbox", 5, "B", "5020230609", null, 50, 20),
        )
    }
}
