include(GoogleTest)

function(add_unit_tests name)
    cmake_parse_arguments(TESTS "" "" "SOURCES;LIBRARIES" ${ARGN})
    add_executable(${name} ${TESTS_SOURCES})
    target_link_libraries(${name} PRIVATE GTest::gtest_main ${TESTS_LIBRARIES})
    use_quality(${name})
    if(TRACKER_LINT AND NOT DEFINED ENV{CI})
        set_property(TARGET ${name} APPEND PROPERTY CXX_CLANG_TIDY "--checks=-clang-analyzer-*")
    endif()
    gtest_discover_tests(${name} DISCOVERY_MODE PRE_TEST)
endfunction()

add_unit_tests(core_tests
    SOURCES core/app_name_test.cpp core/browser_pages_test.cpp core/categories_test.cpp core/controls_test.cpp core/recorder_test.cpp core/search_test.cpp core/text_test.cpp
        core/time_range_test.cpp core/timeline_test.cpp core/totals_test.cpp core/website_test.cpp
    LIBRARIES core)
add_unit_tests(activitywatch_tests
    SOURCES activitywatch/history_test.cpp LIBRARIES activitywatch web_libraries)
add_unit_tests(db_tests SOURCES db/backups_test.cpp db/database_test.cpp LIBRARIES db sqlite3)
add_unit_tests(tracker_tests
    SOURCES tracker/autostart_test.cpp tracker/options_test.cpp tracker/sampler_test.cpp tracker/text_test.cpp
    LIBRARIES tracker_parts)
add_unit_tests(server_tests
    SOURCES server/answers_test.cpp server/category_routes_test.cpp server/data_routes_test.cpp server/edit_routes_test.cpp server/export_test.cpp
        server/history_routes_test.cpp server/server_test.cpp server/tracking_routes_test.cpp
    LIBRARIES server web_libraries)
target_include_directories(server_tests PRIVATE ${CMAKE_CURRENT_SOURCE_DIR})
target_compile_definitions(server_tests PRIVATE ANSWERS_FOLDER="${CMAKE_CURRENT_SOURCE_DIR}/server/answers")
