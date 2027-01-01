add_library(server STATIC
    blocks.cpp category_routes.cpp data_routes.cpp edit_routes.cpp export.cpp history_routes.cpp
    json.cpp requests.cpp server.cpp tracking_routes.cpp)
target_link_libraries(server PUBLIC activitywatch core db PRIVATE web_libraries)
use_quality(server)
