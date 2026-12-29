

import * as Types from "Types";

import { Button, SearchField, TextArea } from "@heroui/react";
import { useEffect, useRef, useState } from "react";
import { FaFileDownload, FaFileUpload, FaUpload } from "react-icons/fa";
import { FaCircleCheck, FaShuffle } from "react-icons/fa6";


import { Dialog, Tip } from "@components/ui";
import { insertPapersFromDOIOrBibtex } from "../../helpers/paperParsing";
import { exportPapersLocally } from "../../helpers/export";

interface Props {
  ongoing: boolean;
  papers: Types.Paper[];
  setPapers: (p: Types.Paper[]) => void;
  getPapers: () => void;
  setSearchedPapers: (p: Types.Paper[]) => void;
  currentRun: Types.RunInformation;
}

export default function Header({
  ongoing,
  papers,
  setPapers,
  getPapers,
  setSearchedPapers,
  currentRun,
}: Props) {
  const [showModal, setShowModal] = useState<string>("");
  const [manual, setManual] = useState("");
  const [err, setErr] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const keysToInclude = ["document_title", "authors", "doi", "year"];
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (ongoing) {
      setSearch("");
    }
  }, [ongoing]);

  useEffect(() => {
    const regex = new RegExp(
      search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    const copy = JSON.parse(JSON.stringify(papers));
    const updated = copy.filter((paper: Types.Paper) =>
      Object.keys(paper)
        .filter((key) => keysToInclude.includes(key))
        .some((key) => regex.test(String(paper[key as keyof typeof paper])))
    );
    setSearchedPapers(updated);
  }, [search, papers]);




  async function handleSubmit(input: File | string | null) {
    if (input === null) {
      return;
    }
    let text = "";
    if (input instanceof File) {
      text = await input.text();
    }
    else if (input === "manual") {
      text = manual;
    }
    try {
      //console.log(manual);
      await insertPapersFromDOIOrBibtex(text);
      getPapers();
      if (input === "manual") {
        setManual("");
        setShowModal("");
      }
      //}
    } catch (error) {
      setManual("");
      setShowModal("error");
      setErr(String(error));
    }
  }

  // Enables the option to do samples for different subsets of papers
  function shufflePapers() {
    const copy = JSON.parse(JSON.stringify(papers));
    let currentIndex = copy.length,
      randomIndex;

    while (currentIndex > 0) {
      randomIndex = Math.floor(Math.random() * currentIndex);
      currentIndex--;
      [copy[currentIndex], copy[randomIndex]] = [
        copy[randomIndex],
        copy[currentIndex],
      ];
    }
    setPapers(copy);
  }

  async function exportPapers() {
    try {
      const con : Array<Types.ConsensusClassification> =
        currentRun.run_id >= 0 ? papers.map((paper) => paper.consensus!) : [];

        const { url } = await exportPapersLocally({
          run_id: currentRun.run_id,
          alias: currentRun.alias,
          consensus: con,
        }) as any;

      const link = document.createElement("a");
      link.href = url;
      link.download = currentRun.alias;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <>
      <div
        className="flex items-center space-x-4"
        style={{
          maxHeight: "30px",
          width: "100%",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          className="title"
          style={{
            marginTop: "-15px",
            whiteSpace: "nowrap",
            width: "max-content",
          }}
        >
          Paper Corpus
        </span>
        <SearchField
          aria-label="Search"
          className="w-10/12"
          fullWidth
          variant="secondary"
          value={search}
          onChange={setSearch}
          isDisabled={ongoing}
        >
          <SearchField.Group className="h-8">
            <SearchField.Input placeholder="Search" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            gap: "8px",
            marginTop: "0px",
          }}
        >
          <Tip content="Import Text">
            <Button
              isDisabled={ongoing}
              size="sm"
              isIconOnly
              variant="tertiary"
              aria-label="Text"
              onPress={() => setShowModal("text")}
            >
              <FaUpload />
            </Button>
          </Tip>
          <Tip content="Import BibTex-File">
            <Button
              isDisabled={ongoing}
              size="sm"
              isIconOnly
              variant="tertiary"
              aria-label="File"
              onPress={() => fileInputRef.current?.click()}
            >
              <FaFileUpload />
            </Button>
          </Tip>
          <input
            type="file"
            style={{
              fontSize: "100px",
              position: "absolute",
              left: "-9999px",
              opacity: "0",
            }}
            onChange={(e) =>
              handleSubmit(e.target.files ? e.target.files[0] : null)
            }
            ref={fileInputRef}
          />
          <Tip content="Export Results">
            <Button
              isDisabled={ongoing}
              size="sm"
              isIconOnly
              variant="tertiary"
              aria-label="Export"
              onPress={exportPapers}
            >
              <FaFileDownload />
            </Button>
          </Tip>
          <Tip content="Shuffle Papers">
            <Button
              isDisabled={ongoing}
              size="sm"
              isIconOnly
              variant="tertiary"
              aria-label="Shuffle"
              onPress={shufflePapers}
            >
              <FaShuffle />
            </Button>
          </Tip>
        </div>
      </div>
      <Dialog
        className="w-[48rem]"
        isOpen={showModal === "text"}
        onClose={() => setShowModal("")}
        title="Add DOI or BibTeX"
      >
        <div className="flex flex-col gap-3 pt-2">
          <TextArea
            aria-label="DOIs or BibTeX"
            fullWidth
            variant="secondary"
            rows={6}
            placeholder="Insert either (a) a list of DOIs (one per line) or (b) bibtex code..."
            style={{ fontSize: "10pt", padding: "10px" }}
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
          <Tip content="Submit Text">
            <Button
              isDisabled={manual.length === 0}
              isIconOnly
              variant="tertiary"
              aria-label="Submit Text"
              onPress={() => handleSubmit("manual")}
            >
              <FaCircleCheck />
            </Button>
          </Tip>
        </div>
      </Dialog>
      <Dialog
        className="w-[28rem] text-danger"
        isOpen={showModal === "error"}
        onClose={() => setShowModal("")}
        title="Error!"
      >
        {err}
      </Dialog>
    </>
  );
}
