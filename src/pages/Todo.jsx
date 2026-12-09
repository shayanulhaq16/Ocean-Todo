import { Link, useNavigate } from "react-router";
import { Report } from 'notiflix/build/notiflix-report-aio';
import { Confirm } from 'notiflix/build/notiflix-confirm-aio';
import { PropagateLoader, BeatLoader } from "react-spinners";
import { jsPDF } from "jspdf";
import { useEffect, useState } from "react";
import { supabase } from "../credentials";
import "../styles.css";

export default function Todo() {

  // ye HTML ko chalanay ke liye ha alert me
  useEffect(() => {
    Report.init({
      plainText: false,
    });
  }, []);

  const [task, setTask] = useState("")
  const [tasksArray, setTasksArray] = useState([])

  const [fetchTask, setFetchTask] = useState(true);

  const [flag, setFlag] = useState(null)

  const [supabaseUser, setSupabaseUser] = useState(null);

  const [addLoader, setAddLoader] = useState(false);
  const [dataLoader, setDataLaoder] = useState(false);
  const [pdfLoader, setPdfLoader] = useState(false);

  const [activeTasks, setActiveTasks] = useState("null");

  const addTask = async () => {

    setAddLoader(true)

    try {

      if (task.trim() !== "") {

        if (flag === null) {

          const { error } = await supabase
            .from('todos')
            .insert({ user_id: supabaseUser, text: task.trim(), task_condition: false })

          if (error) {
            Report.failure(
              "Something went Wrong!",
              error.message,
              'Okay',
            );
          } else {
            setFetchTask(!fetchTask)
            setTask("");
          }

        } else {
          const { error } = await supabase
            .from('todos')
            .update({ text: task })
            .eq('id', flag)

          if (error) {
            Report.failure(
              "Something went Wrong!",
              error.message,
              'Okay',
            );
          } else {
            setFetchTask(!fetchTask);
            setTask("");
            setFlag(null)

          }
        }



      } else {
        Report.warning(
          "Empty Feild",
          "Write Your today's task!",
          'Okay',
        );
      }

    } catch (error) {

      Report.failure(
        "Error",
        error?.message || error,
        'Okay',
      );


    } finally {
      setAddLoader(false)
    }


  }


  const delete_task = async (index) => {

    try {

      const response = await supabase
        .from('todos')
        .delete()
        .eq('id', index)

      setFetchTask(!fetchTask)

    } catch (error) {
      Report.failure(
        "Error",
        error?.message || error,
        'Okay',
      );

    }

  }

  const edit_task = (text, index) => {

    setTask(text)

    setFlag(index)

  }

  const edit_checked = async (value, id) => {
    try {

      const { error } = await supabase
        .from('todos')
        .update({ task_condition: value })
        .eq('id', id)

      if (error) {
        console.log(error.message);
        return
      }

      // checked / unchecked
      setTasksArray((prev) => {
        return prev.map((item) => {
          return item.id === id
            ? { ...item, task_condition: value }
            : item;
        });
      });

    } catch (error) {
      console.log(error?.message || error);

    }
  }

  const navigate = useNavigate();
  const get_user = async () => {

    try {

      const { data: { user } } = await supabase.auth.getUser()

      if (user) {
        setSupabaseUser(user.id)
      } else {
        Report.failure(
          "Error",
          "There is no User login",
          'Okay',
        );
        navigate("/")
      }

    } catch (error) {
      Report.failure(
        "Error",
        error?.message || error,
        'Okay',
      );

    }

  }


  const fetching_allTasks = async () => {
    setDataLaoder(true)

    try {

      const { data, error } = await supabase
        .from('todos')
        .select()
        .eq("user_id", supabaseUser)
        .order('id', { ascending: true })

      if (data) {

        setTasksArray(data)

        setActiveTasks("all")

      } else {
        Report.failure(
          "Something went Wrong!",
          error.message,
          'Okay',
        );
      }

    } catch (error) {
      Report.failure(
        "Error",
        error?.message || error,
        'Okay',
      );

    } finally {
      setDataLaoder(false)
    }



  }


  const signOut = async () => {

    try {

      const { error } = await supabase.auth.signOut()

      if (error) {
        Report.failure(
          "Something went Wrong!",
          error.message,
          'Okay',
        );

      } else {
        setSupabaseUser(null)
        Report.success(
          "Sign Out Success",
          'You are signed out! <br/><br/>- Ocean Todo',
        );
        navigate("/")
      }

    } catch (error) {
      Report.failure(
        "Error",
        error?.message || error,
        'Okay',
      );

    }

  }



  function downloadPdf(tasks) {

    setPdfLoader(true);

    if (tasksArray.length === 0) {
      Report.warning(
        'No Tasks List',
        "There is no Tasks Lists to be printed!",
        'Okay',
      );
      setPdfLoader(false);
      return
    }

    const doc = new jsPDF();

    doc.setFontSize(18); // for heading
    doc.text("Ocean Todo - My Tasks", 14, 20);

    doc.setFontSize(12); // for all tasks
    tasks.forEach((task, index) => {
      doc.text(`${index + 1}. ${task.text}`, 14, 35 + index * 10);
    });

    doc.save("ocean-todo.pdf");
    setPdfLoader(false);

  }

  const allCompletedClear = () => {

    Confirm.show(
      'Delete All Tasks',
      'Do you want to delete all completed tasks?',
      'Yes',
      'No',

      async () => {
        try {
          const { error } = await supabase
            .from('todos')
            .delete()
            .eq('task_condition', true);

          if (error) {
            Report.failure(
              "Something went Wrong!",
              error.message,
              'Okay',
            );
            return;
          }

          setFetchTask(!fetchTask);

        } catch (error) {
          Report.failure(
            "Error",
            error?.message || error,
            'Okay',
          );
        }
      },

      () => {
        return;
      }
    );
  };

  useEffect(() => {

    get_user()



  }, [])

  useEffect(() => {

    if (supabaseUser) {

      fetching_allTasks();
    }


  }, [supabaseUser, fetchTask])



  return (
    <div className="todo-page">
      <header className="todo-header">
        <div className="brand">
          <span className="brand-icon">🌊</span>
          <h1>Ocean Todo</h1>
        </div>
        <Link to="/" className="btn btn-ghost" onClick={() => {
          signOut()
        }}>
          Logout
        </Link>
      </header>

      <main className="todo-card">
        <h2>My Tasks</h2>

        <form className="add-form">
          <input
            type="text"
            name="task"
            placeholder="What do I need to do?"
            autoComplete="off"
            value={task}
            onChange={(e) => setTask(e.target.value)
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addTask();
              }
            }}
          />
          <button type="button" className="btn btn-primary" onClick={addTask}>
            {addLoader
              ?

              <BeatLoader size={8} color="#9e836c" />
              :
              (flag
                ?
                "Update"
                :
                "Add")}
          </button>
        </form>

        <div className="filters">
          <button className={`filter-btn ${activeTasks === "all" && "active"}`} onClick={() => setActiveTasks("all")}>All</button>
          <button className={`filter-btn ${activeTasks === false && "active"}`} onClick={() => setActiveTasks(false)}>Active</button>
          <button className={`filter-btn ${activeTasks === true && "active"}`} onClick={() => setActiveTasks(true)}>Completed</button>
        </div>

        <ul className="todo-list">

          {dataLoader
            ?
            <div className="dataLoader"><PropagateLoader color="#6B4A2F" /></div>
            :
            (activeTasks === false
              ?
              (tasksArray.filter((element) => element.task_condition === false)
                .map((element, index) => {
                  return (<li className="todo-item" key={index}>
                    <input type="checkbox" checked={element.task_condition} onChange={(e) => {
                      edit_checked(e.target.checked, element.id)
                    }} />
                    <span className="todo-text">{element.text}</span>
                    <div className="todo-actions">
                      <button className="edit-btn" aria-label="Edit task" onClick={() => {
                        edit_task(element.text, element.id)
                      }}>
                        ✎
                      </button>
                      <button className="delete-btn" aria-label="Delete task" onClick={() => {
                        if (confirm("Have you complete it!")) {
                          delete_task(element.id)
                        }
                      }}>
                        ✕
                      </button>
                    </div>
                  </li>)
                })
              )
              :
              (activeTasks === true
                ?
                (tasksArray.filter((element) => element.task_condition === true)
                  .map((element, index) => {
                    return (<li className="todo-item" key={index}>
                      <input type="checkbox" checked={element.task_condition} onChange={(e) => {
                        edit_checked((e.target.checked), element.id)
                      }} />
                      <span className="todo-text">{element.text}</span>
                      <div className="todo-actions">
                        <button className="edit-btn" aria-label="Edit task" onClick={() => {
                          edit_task(element.text, element.id)
                        }}>
                          ✎
                        </button>
                        <button className="delete-btn" aria-label="Delete task" onClick={() => {
                          if (confirm("Have you complete it!")) {
                            delete_task(element.id)
                          }
                        }}>
                          ✕
                        </button>
                      </div>
                    </li>)
                  })
                )
                :
                (activeTasks === "all"
                  &&
                  (tasksArray.map((element, index) => {
                    return (<li className="todo-item" key={index}>
                      <input type="checkbox" checked={element.task_condition} onChange={(e) => {
                        edit_checked(e.target.checked, element.id)
                      }} />
                      <span className="todo-text">{element.text}</span>
                      <div className="todo-actions">
                        <button className="edit-btn" aria-label="Edit task" onClick={() => {
                          edit_task(element.text, element.id)
                        }}>
                          ✎
                        </button>
                        <button className="delete-btn" aria-label="Delete task" onClick={() => {
                          if (confirm("Have you complete it!")) {
                            delete_task(element.id)
                          }
                        }}>
                          ✕
                        </button>
                      </div>
                    </li>)
                  }))
                )
              )
            )
          }


        </ul>

        <div className="todo-footer">
          <span>{tasksArray.length} items left</span>
          <div className="footer-actions">
            <button className="btn btn-ghost" onClick={allCompletedClear}>Clear completed</button>
            <button className="btn btn-primary pdf-btn" onClick={() => downloadPdf(tasksArray)}>
              {pdfLoader
                ?
                <PropagateLoader color="#6B4A2F" />
                :
                "Download PDF"
              }

            </button>
          </div>
        </div>
        <footer className="todo-bottom-footer">
          Built with ❤️ by <strong>Shayan Ul Haq</strong>
          <div className="footer-links">
            <a href="https://github.com/shayanulhaq16" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://www.linkedin.com/in/shayan-ul-haq-757192397/" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </div>
        </footer>
      </main>



    </div>
  );
}



// learned how to get value form checkbox (e.target.checked not value)