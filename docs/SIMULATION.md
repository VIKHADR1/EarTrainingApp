# IV and ii

DomainTest.confusionSimulation uses seed 42 and 20 presentations of IV across four practice dates. Every fourth response is ii, with 1800 ms correct response times. The following values were printed by the Java test for the next day.

| Measure | Result |
| --- | --- |
| p | 0.732631 |
| Mastery | 0.722863 |
| Due | 0.082996 |
| Confusion | 0.250000 |
| Priority | 0.218639 |
| Mastered | No |

The inserted sequence was ii, IV, ii, IV, ii, IV. Reproduce with `mvn -f backend/pom.xml -Dtest=DomainTest test`.
