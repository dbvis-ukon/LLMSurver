
import "@styles/index.css";
import * as Types from "Types";
import { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CheckboxGroup,
  ListBox,
  Separator,
  Table,
} from "@heroui/react";
import { FaRegTrashCan, FaCircleInfo } from "react-icons/fa6";
import Create from "@components/Create/Create";
import Graph from "@components/Statistics/Graph";
import Header from "@components/Table/Header";
import Papers from "@components/Table/Papers";
import { Check, Tip } from "@components/ui";
import OnboardingModal from "@components/OnboardingModal";
import { ONBOARDING_OPEN_EVENT} from "@components/OnboardingModal";


import {
  getPapersFromDB,
  deleteRunFromDB,
  getRunsFromDB,
  getRunFromDB
} from "./helpers/db";

export default function App() {
  const [originalPapers, setOriginalPapers] = useState<Types.Paper[]>([]);
  const [papers, setPapers] = useState<Types.Paper[]>([]);
  const EmptyRun: Types.RunInformation = {
    run_id: -1,
    alias: "New Run...",
    type: 0,
    prompt: "",
    created: "",
  };
  const [runOngoing, setRunOngoing] = useState(false);
  const [runs, setRuns] = useState<Types.RunInformation[]>([EmptyRun]);
  const [run, setRun] = useState<Types.RunInformation>(EmptyRun);
  const [runModels, setRunModels] = useState<string[]>([]);
  const [consensus, setConsensus] = useState<string[]>([]);
  const empty: Types.Statistic = {
    total: 0,
    classified: 0,
    included: 0,
    discarded: 0,
    includedBy: [],
  };
  const [statistic, setStatistic] = useState<Types.Statistic>(empty);
  const [searchedPapers, setSearchedPapers] = useState<Types.Paper[]>([]);

  useEffect(() => {
    getPapers();
    getRuns();
  }, []);

  async function getPapers() {
    try {
      const papers = await getPapersFromDB();
      setOriginalPapers(JSON.parse(JSON.stringify(papers)));
      setPapers(JSON.parse(JSON.stringify(papers)));
      setRun(EmptyRun);
      setStatistic((prev: any) => ({ ...prev, total: papers.length }));
    } catch (error) {
      console.error(error);
    }
  }

  async function getRuns(id?: number) {
    try {
      const results = await getRunsFromDB();
      const runs = [EmptyRun, ...results];
      setRuns(runs);
      if (id) {
        const firstAvailableRun = runs.find((run: Types.RunInformation) => run.run_id === id);
        if (firstAvailableRun)
          setRun(firstAvailableRun);
      }
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    if (runOngoing) {
      console.log("running");
    } else if (run.run_id !== -1) {
      getRun();
    }
  }, [runOngoing]);

  useEffect(() => {
    if (run.run_id === -1) {
      setPapers(JSON.parse(JSON.stringify(originalPapers)));
      setConsensus([]);
    } else if (!runOngoing) {
      getRun();
    }
  }, [run]);

  async function getRun() {
    try {
      const data = await getRunFromDB(run.run_id);

      if (data.run && data.run[0]) {
        const usedModels = data.run[0]!.model_responses.map(
          (response: Types.ModelResponse) => response.model_name
        );
        const newPapers: Types.Paper[] = [...data.run];
        papers.forEach((paper) => {
          const existing = newPapers.some(
            (newPaper) => newPaper.paper_id === paper.paper_id
          );
          if (!existing) {
            const updatedPaper = {
              ...paper,
              model_responses: usedModels.map((model: string) => ({
                model_name: model,
                classification: 0,
                answer: "",
              })),
            };
            newPapers.push(updatedPaper);
          }
        });
        handleConsensus(newPapers, usedModels);
        setRunModels(usedModels);
        setConsensus(usedModels);
      }
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    handleConsensus();
  }, [consensus]);

  function handleConsensus(newPapers?: Types.Paper[], newConsensus?: string[]) {
    const usedPapers = newPapers ? newPapers : [...papers];
    const usedConsensus = newConsensus ? newConsensus : [...consensus];
    if (usedPapers.length > 0 && usedPapers[0].model_responses) {
      if (usedConsensus.length > 0) {
        const result: Types.Paper[] = [];
        let includedBy = Array(usedConsensus.length).fill(0);
        let amounts = [0, 0];
        usedPapers.forEach((paper) => {
          const including: string[] = [];
          let discard = false;
          let con: Types.ConsensusClassification = 0;
          paper.model_responses!.forEach((response) => {
            if (usedConsensus.includes(response.model_name)) {
              if (response.classification === 1)
                including.push(response.model_name);
              else if (response.classification === 2) discard = true;
            }
          });
          if (including.length > 0) {
            includedBy[including.length - 1]++;
            amounts[0]++;
            con = 1;
          } else if (discard) {
            amounts[1]++;
            con = 2;
          }
          result.push({
            ...paper,
            consensus: con,
          });
        });
        setPapers(result);
        setStatistic((prev) => ({
          ...prev,
          classified: amounts[0] + amounts[1],
          included: amounts[0],
          discarded: amounts[1],
          includedBy: includedBy,
        }));
      } else {
        setPapers(
          usedPapers.map(({ consensus, ...paper }) => ({
            ...paper,
          }))
        );
        setStatistic({ ...empty, total: usedPapers.length });
      }
    } else {
      setStatistic({ ...empty, total: usedPapers.length });
    }
  }

  async function deleteRun() {
    try {
      const result = await deleteRunFromDB(run.run_id!);

      if (result.run) {
        setRun(EmptyRun);
        const old = [...runs];
        setRuns(old.filter((run) => run.run_id !== result.run));
      }
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div
      style={{
        padding: "10px",
        paddingBottom: "5px",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      {/* Top Section */}
      <div
        style={{
          display: "flex",
          gap: "20px",
          flexWrap: "wrap",
          height: "20%",
        }}
      >
        <Create
          ids={papers.map((paper) => paper.paper_id)}
          getRuns={(run) => getRuns(run)}
          ongoing={runOngoing}
          setOngoing={setRunOngoing}
          papers={papers}
          setPapers={setPapers}
          currentRun={run}
        ></Create>
      </div>

      {/* Middle Section */}
      <div
        style={{
          display: "flex",
          gap: "20px",
          flexWrap: "wrap",
          height: "50%",
        }}
      >
        <Card style={{ flex: "1 1 70%", height: "100%" }}>
          <Card.Header>
            <Header
              ongoing={runOngoing}
              papers={papers}
              setPapers={setPapers}
              getPapers={getPapers}
              setSearchedPapers={setSearchedPapers}
              currentRun={run}
            ></Header>
          </Card.Header>
          <Card.Content
            style={{
              marginTop: "-15px",
              display: "flex",
              flexDirection: "column",
              height: "100%",
            }}
          >
            <Papers papers={searchedPapers}></Papers>
          </Card.Content>
        </Card>

        <div
          style={{
            width: "15%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          <Card style={{ flex: "1 1", height: "50%" }}>
            <Card.Header className="cardheader">Consensus</Card.Header>
            <Card.Content
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
              }}
            >
              <div
                style={{
                  overflowY: "scroll",
                  overflowX: "hidden",
                  flexGrow: 1,
                }}
              >
                {papers.length > 0 && run.run_id !== -1 && (
                  <CheckboxGroup
                    aria-label="Consensus"
                    className="gap-2"
                    value={consensus}
                    onChange={setConsensus}
                    isInvalid={consensus.length === 0}
                  >
                    {runModels.map((model, i) => (
                      <Check value={model} key={i}>
                        {model}
                      </Check>
                    ))}
                  </CheckboxGroup>
                ) || <span>No runs selected</span>}
              </div>
            </Card.Content>
          </Card>

          <Card style={{ flex: "1 1", height: "40%" }}>
            <Card.Header className="cardheader">Statistics</Card.Header>
            <Card.Content
              style={{
                display: "flex",
                flexDirection: "column",
                height: "100%",
              }}
            >
              <div
                style={{
                  overflowY: "scroll",
                  flexGrow: 1,
                }}
              >
                <Table variant="secondary">
                  <Table.Content aria-label="Statistics">
                  <Table.Header className="sr-only">
                    <Table.Column isRowHeader>Statistic</Table.Column>
                    <Table.Column>Value</Table.Column>
                  </Table.Header>
                  <Table.Body>
                    {[
                      ...Object.entries(statistic).filter(
                        ([key]) => key !== "includedBy"
                      ),
                      ...(statistic.includedBy.length > 0
                        ? statistic.includedBy.map((value, i) => [
                          `included by ${i + 1}`,
                          value,
                        ])
                        : []),
                    ].map(([key, value]) => (
                      <Table.Row key={key} id={String(key)}>
                        <Table.Cell>
                          {String(key).charAt(0).toUpperCase() +
                            String(key).slice(1)}
                          :
                        </Table.Cell>
                        <Table.Cell style={{ color: "#3bcefb" }}>
                          {value}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                  </Table.Content>
                </Table>
              </div>
            </Card.Content>
          </Card>
        </div>
      </div>

      {/* Bottom Section */}
      <div
        style={{
          height: "25%",
          display: "flex",
          flexDirection: "row",
          gap: "20px"
        }}
      >
        <Card
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "row",
            gap: "20px",
          }}
        >
          <Card.Content style={{ flex: 3, overflowY: "hidden" }}>
            <h3 className="title">Classification Distribution</h3>
            <div
              style={{
                margin: "10px",
                height: "90%",
                borderRadius: "10px",
                overflowY: "scroll",
              }}
            >
              {papers.length > 0 && run.run_id !== -1 && (
                <Graph
                  classifications={papers.map(
                    (paper) => paper.model_responses || []
                  )}
                  consensus={consensus}
                  type="dist"
                ></Graph>
              )}
            </div>
          </Card.Content>
          <Separator
            style={{ height: "calc(100% - 20px)", marginTop: "10px" }}
            orientation="vertical"
          />
          <Card.Content style={{ flex: 3, overflowY: "hidden" }}>
            <h3 className="title">LLM Agreement</h3>
            <div
              style={{
                margin: "10px",
                height: "90%",
                borderRadius: "10px",
                overflowY: "scroll",
              }}
            >
              {papers.length > 0 && run.run_id !== -1 && (
                <Graph
                  classifications={papers.map(
                    (paper) => paper.model_responses || []
                  )}
                  consensus={consensus}
                  type="except"
                ></Graph>
              )}
            </div>
          </Card.Content>
          <Separator
            style={{ height: "calc(100% - 20px)", marginTop: "10px" }}
            orientation="vertical"
          />



          <Card.Content style={{ flex: 1, paddingLeft: 0, display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
            <div className="cardheader" style={{ flex: "none" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <Badge.Anchor>
                  <div style={{marginRight: "10px"}}>Runs</div>
                  <Badge size="sm">{runs.length-1}</Badge>
                </Badge.Anchor>
                <Tip wrap content="Delete selected run">
                  <Button
                    isDisabled={run.run_id <= 0}
                    size="sm"
                    isIconOnly
                    variant="tertiary"
                    aria-label="Delete"
                    onPress={deleteRun}
                  >
                    <FaRegTrashCan />
                  </Button>
                </Tip>
              </div>
            </div>

            <div style={{ flex: 1, paddingTop: "0.75rem", minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div
                style={{
                  flex: 1,
                  marginTop: "10px",
                  overflowY: "auto",
                  minHeight: 0,
                }}
                className="border border-border rounded-lg px-1 py-2"
              >
                <ListBox
                  aria-label="Runs"
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[run.run_id]}
                  disabledKeys={runOngoing ? runs.map((r) => r.run_id) : []}
                  onSelectionChange={(keys) => {
                    const id = Number([...keys][0]);
                    setRun(runs.find((r) => r.run_id === id) || EmptyRun);
                  }}
                >
                  {runs.map((item) => {
                    const name =
                      (item.type === 1 ? "Sample: " : "") +
                      item.alias
                        .split("_")
                        .map(
                          (word) => word.charAt(0).toUpperCase() + word.slice(1)
                        )
                        .join(" ");
                    return (
                      <ListBox.Item
                        key={item.run_id}
                        id={item.run_id}
                        textValue={name}
                        className="rounded-lg data-[selected=true]:bg-default"
                      >
                        {name}
                      </ListBox.Item>
                    );
                  })}
                </ListBox>
              </div>
            </div>
          </Card.Content>

        </Card>
      </div>

      {/* Footer Section */}
      <footer className="text-gray-400 flex justify-between items-center" style={{marginTop: "0px", fontSize: "10px"}}>
        <div className="text-left"><span><a href="https://github.com/dbvis-ukon/LLMSurver" target="_blank" rel="noopener noreferrer">Github</a></span><span> | </span><span style={{userSelect: "none"}}>Please cite as: </span><span><a href="https://orcid.org/0000-0001-7049-5203">Lucas Joos</a>, <a href="https://orcid.org/0000-0001-7966-9740">Daniel A. Keim</a>, and <a href="https://orcid.org/0000-0001-8076-1376">Maximilian T. Fischer</a>. <i>"Cutting Through the Clutter: The Potential of LLMs for Efficient Filtration in Systematic Literature Reviews"</i> in EuroVis Workshop on Visual Analytics (EuroVA), 2025. doi: <a href="https://doi.org/10.2312/eurova.20251105">10.2312/eurova.20251105</a></span></div>
        <div className="text-end"><a href="https://www.vis.uni-konstanz.de">DBVIS Research Lab, University of Konstanz, 2025</a>&nbsp; |  &nbsp;
          <a href="https://www.vis.uni-konstanz.de/en/imprint">Legal Notice</a> | <a href="https://www.vis.uni-konstanz.de/en/datenschutz">Data Protection</a>
        </div>
      </footer>
      <OnboardingModal></OnboardingModal>
      <Tip wrap content="Help">
      <div style={{
                    cursor: "pointer",
                    height: "24px",
                    position: "fixed",
                    right: "20px",
                    zIndex: "5",
                    bottom: "20px",
                    boxShadow: "1px 3px 1px black"
                }}>
                  <FaCircleInfo size="25px" onClick={() => window.dispatchEvent(new Event(ONBOARDING_OPEN_EVENT))} />
                </div>
      </Tip>
    </div>
  );
}
