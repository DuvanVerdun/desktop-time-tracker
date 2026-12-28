include(GoogleTest)

function(add_unit_tests name)
    cmake_parse_arguments(TESTS "" "" "SOURCES;LIBRARIES" ${ARGN})
    add_executable(${name} ${TESTS_SOURCES})
    target_link_libraries(${name} PRIVATE GTest::gtest_main ${TESTS_LIBRARIES})
    use_quality(${name})
    gtest_discover_tests(${name} DISCOVERY_MODE PRE_TEST)
endfunction()

add_unit_tests(core_tests SOURCES core/time_range_test.cpp LIBRARIES core)
