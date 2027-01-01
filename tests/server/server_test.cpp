#include "server/server_fixture.h"

namespace server {
namespace {

TEST_F(ServerTest, RefusesOtherWebsites) {
    const std::string own = "localhost:" + std::to_string(server.port());
    EXPECT_EQ(status_of(client.Get("/api/status",
                                   httplib::Headers{{"Host", own}, {"Origin", "http://" + own}})),
              200);
    EXPECT_EQ(
        status_of(client.Get("/api/status", httplib::Headers{{"Origin", "https://example.com"}})),
        403);
    EXPECT_EQ(status_of(client.Get("/api/status", httplib::Headers{{"Host", "example.com"}})), 403);
}

TEST_F(ServerTest, ReportsAPortThatIsTaken) {
    EXPECT_THROW(
        const Server second(database, backups, controls, recorder, pages, "", server.port()),
        std::runtime_error);
}

}
}
